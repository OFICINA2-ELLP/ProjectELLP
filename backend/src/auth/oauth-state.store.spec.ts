import type { Request } from 'express';
import { OAUTH_STATE_COOKIE, OAuthStateStore } from './oauth-state.store';

function mockRequest(cookies: Record<string, string> = {}) {
  const cookie = jest.fn();
  const clearCookie = jest.fn();
  const req = { cookies, res: { cookie, clearCookie } } as unknown as Request;
  return { req, cookie, clearCookie };
}

describe('OAuthStateStore', () => {
  const store = new OAuthStateStore();

  it('gera um state e o guarda em cookie httpOnly', () => {
    const { req, cookie } = mockRequest();
    let generated = '';

    store.store(req, (err, state) => {
      expect(err).toBeNull();
      generated = state;
    });

    expect(generated).toMatch(/^[0-9a-f]{32}$/);
    expect(cookie).toHaveBeenCalledWith(
      OAUTH_STATE_COOKIE,
      generated,
      expect.objectContaining({ httpOnly: true, sameSite: 'lax', path: '/' }),
    );
  });

  it('aceita o state que corresponde ao cookie', () => {
    const { req, clearCookie } = mockRequest({
      [OAUTH_STATE_COOKIE]: 'abc123',
    });
    const verify = jest.fn();

    store.verify(req, 'abc123', (err, ok) => {
      verify(err, ok);
    });

    expect(verify).toHaveBeenCalledWith(null, true);
    expect(clearCookie).toHaveBeenCalledWith(OAUTH_STATE_COOKIE, { path: '/' });
  });

  it('rejeita state ausente ou diferente', () => {
    const semCookie = mockRequest();
    const diferente = mockRequest({ [OAUTH_STATE_COOKIE]: 'abc123' });
    const verify = jest.fn();

    store.verify(semCookie.req, 'abc123', (err, ok) => {
      verify(err, ok);
    });
    store.verify(diferente.req, 'outro', (err, ok) => {
      verify(err, ok);
    });

    expect(verify).toHaveBeenNthCalledWith(1, null, false);
    expect(verify).toHaveBeenNthCalledWith(2, null, false);
  });
});
