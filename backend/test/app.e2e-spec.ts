import { Test, TestingModule } from '@nestjs/testing';
import { ExecutionContext, INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { AuthModule } from './../src/auth/auth.module';
import { GoogleAuthGuard } from './../src/auth/google-auth.guard';
import {
  envValidationOptions,
  envValidationSchema,
} from './../src/config/env.validation';
import { PrismaModule } from './../src/prisma/prisma.module';
import { PrismaService } from './../src/prisma/prisma.service';

type StoredProgress = {
  id: string;
  userId: string;
  levelId: string;
  completed: boolean;
  attempts: number;
  createdAt: Date;
  updatedAt: Date;
};

type ProgressUpsertArgs = {
  where: { userId_levelId: { userId: string; levelId: string } };
  create: {
    userId: string;
    levelId: string;
    completed: boolean;
    attempts: number;
  };
  update: { completed: boolean; attempts: { increment: number } };
};

type ProgressBody = {
  items: Array<{
    levelId: string;
    completed: boolean;
    attempts: number;
    updatedAt: string;
  }>;
  summary: {
    completed: number;
    total: number;
    totalAttempts: number;
    currentLevelId: string | null;
  };
};

/** Prisma em memória: permite testar as rotas sem depender de um banco. */
class FakePrismaService {
  private readonly levels = [
    { id: 'level-1', order: 1, name: 'Fase 1' },
    { id: 'level-2', order: 2, name: 'Fase 2' },
    { id: 'level-3', order: 3, name: 'Fase 3' },
    { id: 'level-4', order: 4, name: 'Fase 4' },
  ];
  private readonly records: StoredProgress[] = [];

  readonly level = {
    findMany: jest.fn(() => Promise.resolve([...this.levels])),
  };

  readonly progress = {
    findMany: jest.fn(({ where }: { where: { userId: string } }) =>
      Promise.resolve(
        this.records
          .filter((record) => record.userId === where.userId)
          .map(({ levelId, completed, attempts, updatedAt }) => ({
            levelId,
            completed,
            attempts,
            updatedAt,
          })),
      ),
    ),
    findUnique: jest.fn(({ where }: { where: ProgressUpsertArgs['where'] }) =>
      Promise.resolve(
        this.records.find(
          (record) =>
            record.userId === where.userId_levelId.userId &&
            record.levelId === where.userId_levelId.levelId,
        ) ?? null,
      ),
    ),
    upsert: jest.fn(({ where, create, update }: ProgressUpsertArgs) => {
      const existing = this.records.find(
        (record) =>
          record.userId === where.userId_levelId.userId &&
          record.levelId === where.userId_levelId.levelId,
      );

      if (existing) {
        existing.completed = update.completed;
        existing.attempts += update.attempts.increment;
        existing.updatedAt = new Date();
        return Promise.resolve({
          levelId: existing.levelId,
          completed: existing.completed,
          attempts: existing.attempts,
          updatedAt: existing.updatedAt,
        });
      }

      const record: StoredProgress = {
        id: `progress-${this.records.length + 1}`,
        ...create,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      this.records.push(record);
      return Promise.resolve({
        levelId: record.levelId,
        completed: record.completed,
        attempts: record.attempts,
        updatedAt: record.updatedAt,
      });
    }),
  };
}

describe('HealthController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  it('/health (GET)', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect({ status: 'ok' });
  });

  afterEach(async () => {
    await app.close();
  });
});

describe('Autenticação (e2e, issue #14)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  it('/me sem cookie retorna 401', () => {
    return request(app.getHttpServer()).get('/me').expect(401);
  });

  it('/me com cookie de sessão válido retorna o usuário', async () => {
    const token = await app.get(JwtService).signAsync({
      sub: 'u1',
      email: 'ana@example.com',
      name: 'Ana',
    });

    const response = await request(app.getHttpServer())
      .get('/me')
      .set('Cookie', `session=${token}`)
      .expect(200);

    expect(response.body).toEqual({
      id: 'u1',
      email: 'ana@example.com',
      name: 'Ana',
    });
  });

  it('callback com state inválido é rejeitado', () => {
    return request(app.getHttpServer())
      .get('/auth/google/callback?code=fake&state=invalido')
      .expect(401);
  });

  it('callback cancelado pelo Google redireciona para /login', () => {
    return request(app.getHttpServer())
      .get('/auth/google/callback?error=access_denied')
      .expect(302)
      .expect('Location', 'http://localhost:3000/login');
  });

  it('logout limpa o cookie de sessão', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/logout')
      .expect(200);

    expect(response.body).toEqual({ ok: true });
    expect(response.headers['set-cookie']).toEqual(
      expect.arrayContaining([expect.stringContaining('session=;')]),
    );
  });

  afterEach(async () => {
    await app.close();
  });
});

describe('Callback do Google (e2e, guard simulado)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideGuard(GoogleAuthGuard)
      .useValue({
        canActivate: (context: ExecutionContext) => {
          const req = context.switchToHttp().getRequest<{ user?: unknown }>();
          req.user = { id: 'u-google', email: 'ana@example.com', name: 'Ana' };
          return true;
        },
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  it('emite cookie httpOnly e redireciona para /jogo', async () => {
    const response = await request(app.getHttpServer())
      .get('/auth/google/callback')
      .expect(302);

    expect(response.headers.location).toBe('http://localhost:3000/jogo');
    expect(response.headers['set-cookie']).toEqual(
      expect.arrayContaining([
        expect.stringContaining('session='),
        expect.stringContaining('HttpOnly'),
      ]),
    );
  });

  afterEach(async () => {
    await app.close();
  });
});

describe('Configuração de produção (e2e, issue #14)', () => {
  const originalEnv = { ...process.env };
  const productionEnv = {
    NODE_ENV: 'production',
    DATABASE_URL:
      'postgresql://postgres.ref:senha@host.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1',
    DIRECT_URL:
      'postgresql://postgres.ref:senha@host.pooler.supabase.com:5432/postgres',
    JWT_SECRET: 'uma-chave-longa-e-aleatoria-com-mais-de-32-caracteres',
    GOOGLE_CLIENT_ID: 'real-client.apps.googleusercontent.com',
    GOOGLE_CLIENT_SECRET: 'real-client-secret',
    GOOGLE_CALLBACK_URL: 'https://app.vercel.app/api/auth/google/callback',
    FRONTEND_URL: 'https://app.vercel.app',
  };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  // ConfigModule.forRoot valida no momento em que é chamado, por isso o teste
  // recria o módulo depois de ajustar o ambiente (o AppModule é importado
  // no topo do arquivo, quando NODE_ENV ainda é "test").
  const compileConfig = () =>
    Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          validationSchema: envValidationSchema,
          validationOptions: envValidationOptions,
        }),
      ],
    }).compile();

  it('não inicia em produção sem JWT_SECRET', async () => {
    Object.assign(process.env, productionEnv);
    delete process.env.JWT_SECRET;

    await expect(compileConfig()).rejects.toThrow(/JWT_SECRET/);
  });

  it('não inicia em produção com placeholder do Google', async () => {
    Object.assign(process.env, productionEnv, {
      GOOGLE_CLIENT_ID: 'missing-google-client-id',
    });

    await expect(compileConfig()).rejects.toThrow(/GOOGLE_CLIENT_ID/);
  });

  it('não usa o fallback de JWT_SECRET em produção', async () => {
    Object.assign(process.env, productionEnv, {
      JWT_SECRET: 'dev-only-change-me',
    });

    await expect(
      Test.createTestingModule({
        imports: [
          ConfigModule.forRoot({ isGlobal: true }),
          PrismaModule,
          AuthModule,
        ],
      }).compile(),
    ).rejects.toThrow(/JWT_SECRET inválido em produção/);
  });
});

describe('Catálogo e progresso autenticados (e2e, issue #41)', () => {
  let app: INestApplication<App>;
  let fakePrisma: FakePrismaService;
  let jwt: JwtService;

  const cookieFor = async (userId: string) =>
    `session=${await jwt.signAsync({
      sub: userId,
      email: `${userId}@example.com`,
      name: userId,
    })}`;

  beforeEach(async () => {
    fakePrisma = new FakePrismaService();
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(fakePrisma)
      .compile();

    app = moduleFixture.createNestApplication();
    app.use(cookieParser());
    await app.init();
    jwt = app.get(JwtService);
  });

  it('exige sessão JWT nas três rotas', async () => {
    await request(app.getHttpServer()).get('/levels').expect(401);
    await request(app.getHttpServer()).get('/progress').expect(401);
    await request(app.getHttpServer()).put('/progress/level-1').expect(401);
  });

  it('entrega só a primeira fase liberada para usuário novo', async () => {
    const response = await request(app.getHttpServer())
      .get('/levels')
      .set('Cookie', await cookieFor('u1'))
      .expect(200);
    const levels = response.body as Array<{ id: string; status: string }>;

    expect(levels.map((level) => level.status)).toEqual([
      'unlocked',
      'locked',
      'locked',
      'locked',
    ]);
  });

  it('desbloqueia a fase seguinte e persiste a conclusão', async () => {
    const cookie = await cookieFor('u1');
    const saved = await request(app.getHttpServer())
      .put('/progress/level-1')
      .set('Cookie', cookie)
      .expect(200);

    expect(saved.body).toEqual(
      expect.objectContaining({
        levelId: 'level-1',
        completed: true,
        alreadyCompleted: false,
        nextLevelId: 'level-2',
      }),
    );

    const levels = await request(app.getHttpServer())
      .get('/levels')
      .set('Cookie', cookie)
      .expect(200);
    expect(
      (levels.body as Array<{ status: string }>).map((level) => level.status),
    ).toEqual(['completed', 'unlocked', 'locked', 'locked']);

    const progress = await request(app.getHttpServer())
      .get('/progress')
      .set('Cookie', cookie)
      .expect(200);
    expect((progress.body as ProgressBody).summary).toEqual({
      completed: 1,
      total: 4,
      totalAttempts: 1,
      currentLevelId: 'level-2',
    });
  });

  it('soma mortes à tentativa vencedora sem duplicar o registro', async () => {
    const cookie = await cookieFor('u1');
    await request(app.getHttpServer())
      .put('/progress/level-1')
      .set('Cookie', cookie)
      .expect(200);
    const second = await request(app.getHttpServer())
      .put('/progress/level-1')
      .set('Cookie', cookie)
      .send({ deaths: 3 })
      .expect(200);

    expect(second.body).toEqual(
      expect.objectContaining({ alreadyCompleted: true, attempts: 5 }),
    );
    const progress = await request(app.getHttpServer())
      .get('/progress')
      .set('Cookie', cookie)
      .expect(200);
    const body = progress.body as ProgressBody;
    expect(body.items).toHaveLength(1);
    expect(body.items[0].attempts).toBe(5);
    expect(body.summary.totalAttempts).toBe(5);
  });

  it('rejeita fase bloqueada, ID inválido e fase inexistente', async () => {
    const cookie = await cookieFor('u1');

    await request(app.getHttpServer())
      .put('/progress/level-2')
      .set('Cookie', cookie)
      .expect(403);
    await request(app.getHttpServer())
      .put('/progress/nivel-1')
      .set('Cookie', cookie)
      .expect(400);
    await request(app.getHttpServer())
      .put('/progress/level-99')
      .set('Cookie', cookie)
      .expect(404);
    expect(fakePrisma.progress.upsert).not.toHaveBeenCalled();
  });

  it('isola o catálogo e o progresso entre usuários', async () => {
    const cookieA = await cookieFor('u1');
    const cookieB = await cookieFor('u2');
    await request(app.getHttpServer())
      .put('/progress/level-1')
      .set('Cookie', cookieA)
      .expect(200);

    const levelsB = await request(app.getHttpServer())
      .get('/levels')
      .set('Cookie', cookieB)
      .expect(200);
    expect(
      (levelsB.body as Array<{ status: string }>).map((level) => level.status),
    ).toEqual(['unlocked', 'locked', 'locked', 'locked']);

    const progressB = await request(app.getHttpServer())
      .get('/progress')
      .set('Cookie', cookieB)
      .expect(200);
    expect(progressB.body as ProgressBody).toEqual({
      items: [],
      summary: {
        completed: 0,
        total: 4,
        totalAttempts: 0,
        currentLevelId: 'level-1',
      },
    });

    const progressA = await request(app.getHttpServer())
      .get('/progress')
      .set('Cookie', cookieA)
      .expect(200);
    expect((progressA.body as ProgressBody).summary.completed).toBe(1);
  });

  it('rejeita token adulterado, expirado ou de outro segredo (401)', async () => {
    const payload = { sub: 'u1', email: 'u1@example.com', name: 'u1' };
    const valid = await jwt.signAsync(payload);
    const tokens = {
      adulterado: `${valid.slice(0, -2)}xx`,
      expirado: await jwt.signAsync(payload, { expiresIn: '-1s' }),
      'outro segredo': await new JwtService({
        secret: 'outro-segredo-qualquer',
      }).signAsync(payload),
      'sem sub': await jwt.signAsync({ email: 'u1@example.com' }),
      lixo: 'nao-e-um-jwt',
    };

    for (const [motivo, token] of Object.entries(tokens)) {
      for (const route of ['/me', '/levels', '/progress']) {
        const response = await request(app.getHttpServer())
          .get(route)
          .set('Cookie', `session=${token}`);
        expect([motivo, route, response.status]).toEqual([motivo, route, 401]);
      }
    }
  });

  it('usuário novo começa sem progresso e com a fase 1 para jogar', async () => {
    const response = await request(app.getHttpServer())
      .get('/progress')
      .set('Cookie', await cookieFor('novo'))
      .expect(200);

    expect(response.body as ProgressBody).toEqual({
      items: [],
      summary: {
        completed: 0,
        total: 4,
        totalAttempts: 0,
        currentLevelId: 'level-1',
      },
    });
  });

  it('não permite pular fases, mesmo com uma anterior concluída', async () => {
    const cookie = await cookieFor('u1');
    await request(app.getHttpServer())
      .put('/progress/level-1')
      .set('Cookie', cookie)
      .expect(200);

    await request(app.getHttpServer())
      .put('/progress/level-3')
      .set('Cookie', cookie)
      .expect(403);

    const progress = await request(app.getHttpServer())
      .get('/progress')
      .set('Cookie', cookie)
      .expect(200);
    expect((progress.body as ProgressBody).items).toHaveLength(1);
  });

  it('conclui todas as fases em ordem e o resumo fica sem fase atual', async () => {
    const cookie = await cookieFor('u1');
    const next: Array<string | null> = [];

    for (const id of ['level-1', 'level-2', 'level-3', 'level-4']) {
      const response = await request(app.getHttpServer())
        .put(`/progress/${id}`)
        .set('Cookie', cookie)
        .expect(200);
      next.push((response.body as { nextLevelId: string | null }).nextLevelId);
    }
    expect(next).toEqual(['level-2', 'level-3', 'level-4', null]);

    const progress = await request(app.getHttpServer())
      .get('/progress')
      .set('Cookie', cookie)
      .expect(200);
    const body = progress.body as ProgressBody;
    expect(body.items.map((item) => item.levelId)).toEqual([
      'level-1',
      'level-2',
      'level-3',
      'level-4',
    ]);
    expect(body.summary).toEqual({
      completed: 4,
      total: 4,
      totalAttempts: 4,
      currentLevelId: null,
    });
  });

  it('ignora userId enviado no corpo ou na query: vale só a sessão', async () => {
    const cookieA = await cookieFor('u1');
    const cookieB = await cookieFor('u2');

    await request(app.getHttpServer())
      .put('/progress/level-1?userId=u2')
      .set('Cookie', cookieA)
      .send({ userId: 'u2' })
      .expect(200);

    const progressB = await request(app.getHttpServer())
      .get('/progress?userId=u1')
      .set('Cookie', cookieB)
      .expect(200);
    expect((progressB.body as ProgressBody).items).toEqual([]);

    const progressA = await request(app.getHttpServer())
      .get('/progress')
      .set('Cookie', cookieA)
      .expect(200);
    expect((progressA.body as ProgressBody).items).toHaveLength(1);
  });

  afterEach(async () => {
    await app.close();
  });
});
