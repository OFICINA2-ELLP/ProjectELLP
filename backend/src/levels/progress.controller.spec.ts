import { BadRequestException } from '@nestjs/common';
import type { Request } from 'express';
import type { SessionUser } from '../auth/session-user';
import { ProgressController } from './progress.controller';
import { ProgressService } from './progress.service';

describe('ProgressController', () => {
  const completeLevel = jest.fn();
  const service = { completeLevel } as unknown as ProgressService;
  const controller = new ProgressController(service);
  const req = {
    user: { sub: 'u1', email: 'ana@example.com', name: 'Ana' },
  } as Request & { user: SessionUser };

  beforeEach(() => completeLevel.mockReset());

  it('rejeita um levelId fora do formato esperado', () => {
    expect(() => controller.complete(req, 'nivel-1', {})).toThrow(
      BadRequestException,
    );
    expect(completeLevel).not.toHaveBeenCalled();
  });

  it('usa o usuário da sessão, nunca um ID recebido no corpo', async () => {
    await controller.complete(req, 'level-2', {});

    expect(completeLevel).toHaveBeenCalledWith('u1', 'level-2', 0);
  });

  it('repassa as mortes da partida', async () => {
    await controller.complete(req, 'level-2', { deaths: 5 });

    expect(completeLevel).toHaveBeenCalledWith('u1', 'level-2', 5);
  });

  it('aceita o corpo ausente (cliente antigo)', async () => {
    await controller.complete(req, 'level-2', undefined);

    expect(completeLevel).toHaveBeenCalledWith('u1', 'level-2', 0);
  });

  it.each([-1, 1.5, 1001, '3', null, NaN])(
    'rejeita deaths inválido (%p)',
    (deaths) => {
      expect(() => controller.complete(req, 'level-2', { deaths })).toThrow(
        BadRequestException,
      );
      expect(completeLevel).not.toHaveBeenCalled();
    },
  );
});
