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
