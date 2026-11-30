import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { GoogleAuthGuard } from './google-auth.guard';
import { OAuthDeniedException } from './oauth-denied.filter';

describe('GoogleAuthGuard.handleRequest', () => {
  const guard = new GoogleAuthGuard();
  const contextWith = (query?: Record<string, string>) =>
    ({
      switchToHttp: () => ({ getRequest: () => ({ query }) }),
    }) as unknown as ExecutionContext;

  it('devolve o usuário autenticado', () => {
    const user = { id: 'u1' };
    expect(guard.handleRequest(null, user, undefined, contextWith({}))).toBe(
      user,
    );
  });

  it('trata access_denied como login cancelado, não como 401', () => {
    expect(() =>
      guard.handleRequest(
        null,
        false,
        undefined,
        contextWith({ error: 'access_denied' }),
      ),
    ).toThrow(OAuthDeniedException);
  });

  it('repassa o erro do Passport', () => {
    const error = new Error('falha no Google');
    expect(() =>
      guard.handleRequest(error, false, undefined, contextWith({})),
    ).toThrow(error);
  });

  it('lança 401 quando não há usuário', () => {
    expect(() =>
      guard.handleRequest(null, false, undefined, contextWith({})),
    ).toThrow(UnauthorizedException);
  });

  it('lida com requisição sem query', () => {
    expect(() =>
      guard.handleRequest(null, false, undefined, contextWith(undefined)),
    ).toThrow(UnauthorizedException);
  });
});
