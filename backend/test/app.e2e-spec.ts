import { Test, TestingModule } from '@nestjs/testing';
import { ExecutionContext, INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { GoogleAuthGuard } from './../src/auth/google-auth.guard';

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
