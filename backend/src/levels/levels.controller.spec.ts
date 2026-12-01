import type { Request } from 'express';
import type { SessionUser } from '../auth/session-user';
import { LevelsController } from './levels.controller';
import { LevelsService } from './levels.service';

describe('LevelsController', () => {
  it('lista as fases do usuário da sessão (RF16, RF17, RF18)', async () => {
    const catalog = [
      { id: 'level-1', order: 1, name: 'Fase 1', status: 'unlocked' },
    ];
    const listForUser = jest.fn().mockResolvedValue(catalog);
    const controller = new LevelsController({
      listForUser,
    } as unknown as LevelsService);
    const req = {
      user: { sub: 'u1', email: 'ana@example.com', name: 'Ana' },
    } as Request & { user: SessionUser };

    await expect(controller.list(req)).resolves.toEqual(catalog);
    expect(listForUser).toHaveBeenCalledWith('u1');
  });
});
