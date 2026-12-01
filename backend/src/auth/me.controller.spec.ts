import type { Request } from 'express';
import { MeController } from './me.controller';
import type { SessionUser } from './session-user';

describe('MeController', () => {
  it('devolve apenas id, e-mail e nome do usuário da sessão (RF13)', () => {
    const req = {
      user: { sub: 'u1', email: 'ana@example.com', name: 'Ana', iat: 1 },
    } as unknown as Request & { user: SessionUser };

    expect(new MeController().me(req)).toEqual({
      id: 'u1',
      email: 'ana@example.com',
      name: 'Ana',
    });
  });
});
