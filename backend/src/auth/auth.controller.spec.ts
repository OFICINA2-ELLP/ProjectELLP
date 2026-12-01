import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { SESSION_COOKIE } from './jwt-auth.guard';

describe('AuthController', () => {
  const signSession = jest.fn();
  const auth = { signSession } as unknown as AuthService;
  const user = { id: 'u1', email: 'ana@example.com', name: 'Ana' };

  const makeRes = () => {
    const mocks = {
      cookie: jest.fn(),
      redirect: jest.fn(),
      clearCookie: jest.fn(),
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    return { mocks, res: mocks as unknown as Response };
  };

  const makeController = (frontendUrl?: string) =>
    new AuthController(auth, {
      get: () => frontendUrl,
    } as unknown as ConfigService);

  beforeEach(() => signSession.mockReset());

  it('callback grava o cookie httpOnly e redireciona ao jogo (RF13)', async () => {
    signSession.mockResolvedValue('jwt-token');
    const { res, mocks } = makeRes();

    await makeController('https://app.test').googleCallback(
      { user } as Request & { user: typeof user },
      res,
    );

    expect(signSession).toHaveBeenCalledWith(user);
    expect(mocks.cookie).toHaveBeenCalledWith(
      SESSION_COOKIE,
      'jwt-token',
      expect.objectContaining({ httpOnly: true, sameSite: 'lax', path: '/' }),
    );
    expect(mocks.redirect).toHaveBeenCalledWith('https://app.test/jogo');
  });

  it('usa localhost:3000 quando FRONTEND_URL não está definida', async () => {
    signSession.mockResolvedValue('jwt-token');
    const { res, mocks } = makeRes();

    await makeController().googleCallback(
      { user } as Request & { user: typeof user },
      res,
    );

    expect(mocks.redirect).toHaveBeenCalledWith('http://localhost:3000/jogo');
  });

  it('logout limpa o cookie e responde 200 (RF20)', () => {
    const { res, mocks } = makeRes();

    makeController().logout(res);

    expect(mocks.clearCookie).toHaveBeenCalledWith(
      SESSION_COOKIE,
      expect.objectContaining({ httpOnly: true, path: '/' }),
    );
    expect(mocks.status).toHaveBeenCalledWith(200);
    expect(mocks.json).toHaveBeenCalledWith({ ok: true });
  });

  it('marca o cookie como secure apenas em produção', async () => {
    signSession.mockResolvedValue('jwt-token');
    const previous = process.env.NODE_ENV;
    try {
      process.env.NODE_ENV = 'production';
      const { res, mocks } = makeRes();
      await makeController().googleCallback(
        { user } as Request & { user: typeof user },
        res,
      );
      expect(mocks.cookie).toHaveBeenCalledWith(
        SESSION_COOKIE,
        'jwt-token',
        expect.objectContaining({ secure: true }),
      );
    } finally {
      process.env.NODE_ENV = previous;
    }
  });

  it('googleLogin não faz nada além de acionar o guard', () => {
    expect(makeController().googleLogin()).toBeUndefined();
  });
});
