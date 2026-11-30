import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { LevelsService } from './levels.service';

const catalogFromSeed = [
  { id: 'level-1', order: 1, name: 'Fase 1' },
  { id: 'level-2', order: 2, name: 'Fase 2' },
  { id: 'level-3', order: 3, name: 'Fase 3' },
  { id: 'level-4', order: 4, name: 'Fase 4' },
];

describe('LevelsService', () => {
  const levelFindMany = jest.fn();
  const progressFindMany = jest.fn();
  const prisma = {
    level: { findMany: levelFindMany },
    progress: { findMany: progressFindMany },
  } as unknown as PrismaService;
  const service = new LevelsService(prisma);

  beforeEach(() => {
    levelFindMany.mockReset();
    progressFindMany.mockReset();
    levelFindMany.mockResolvedValue(catalogFromSeed);
    progressFindMany.mockResolvedValue([]);
  });

  it('libera apenas a primeira fase para um usuário novo', async () => {
    await expect(service.listForUser('u1')).resolves.toEqual([
      { id: 'level-1', order: 1, name: 'Fase 1', status: 'unlocked' },
      { id: 'level-2', order: 2, name: 'Fase 2', status: 'locked' },
      { id: 'level-3', order: 3, name: 'Fase 3', status: 'locked' },
      { id: 'level-4', order: 4, name: 'Fase 4', status: 'locked' },
    ]);
    expect(progressFindMany).toHaveBeenCalledWith({
      where: { userId: 'u1' },
      select: { levelId: true, completed: true },
    });
  });

  it('libera a fase seguinte depois que a anterior foi concluída', async () => {
    progressFindMany.mockResolvedValue([
      { levelId: 'level-1', completed: true },
    ]);

    const catalog = await service.listForUser('u1');

    expect(catalog.map((level) => level.status)).toEqual([
      'completed',
      'unlocked',
      'locked',
      'locked',
    ]);
  });

  it('não libera uma fase pulando a anterior', async () => {
    progressFindMany.mockResolvedValue([
      { levelId: 'level-3', completed: true },
    ]);

    const catalog = await service.listForUser('u1');

    expect(catalog.map((level) => level.status)).toEqual([
      'unlocked',
      'locked',
      'completed',
      'locked',
    ]);
  });

  it('rejeita a gravação de uma fase bloqueada', async () => {
    await expect(
      service.assertUnlocked('u1', 'level-2'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejeita um ID de fase inexistente', async () => {
    await expect(
      service.assertUnlocked('u1', 'level-99'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
