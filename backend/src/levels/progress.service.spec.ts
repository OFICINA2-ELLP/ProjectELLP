import { ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { LevelsService } from './levels.service';
import { ProgressService } from './progress.service';

const updatedAt = new Date('2026-11-29T12:00:00.000Z');
const catalog = [
  { id: 'level-1', order: 1, name: 'Fase 1', status: 'completed' as const },
  { id: 'level-2', order: 2, name: 'Fase 2', status: 'unlocked' as const },
  { id: 'level-3', order: 3, name: 'Fase 3', status: 'locked' as const },
  { id: 'level-4', order: 4, name: 'Fase 4', status: 'locked' as const },
];

describe('ProgressService', () => {
  const progressFindMany = jest.fn();
  const progressFindUnique = jest.fn();
  const progressUpsert = jest.fn();
  const prisma = {
    progress: {
      findMany: progressFindMany,
      findUnique: progressFindUnique,
      upsert: progressUpsert,
    },
  } as unknown as PrismaService;

  const assertUnlocked = jest.fn();
  const listForUser = jest.fn();
  const levels = {
    assertUnlocked,
    listForUser,
  } as unknown as LevelsService;

  const service = new ProgressService(prisma, levels);

  beforeEach(() => {
    progressFindMany.mockReset();
    progressFindUnique.mockReset();
    progressUpsert.mockReset();
    assertUnlocked.mockReset();
    listForUser.mockReset();
    listForUser.mockResolvedValue(catalog);
  });

  it('retorna somente o progresso do usuário pedido', async () => {
    progressFindMany.mockResolvedValue([
      { levelId: 'level-1', completed: true, attempts: 3, updatedAt },
    ]);

    const result = await service.getForUser('u1');

    expect(progressFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'u1' } }),
    );
    expect(result.items).toEqual([
      {
        levelId: 'level-1',
        completed: true,
        attempts: 3,
        updatedAt: '2026-11-29T12:00:00.000Z',
      },
    ]);
    expect(result.summary).toEqual({
      completed: 1,
      total: 4,
      totalAttempts: 3,
      currentLevelId: 'level-2',
    });
  });

  it('não grava uma fase bloqueada', async () => {
    assertUnlocked.mockRejectedValue(new ForbiddenException());

    await expect(service.completeLevel('u1', 'level-2')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(progressUpsert).not.toHaveBeenCalled();
  });

  it('grava a conclusão pela chave composta e devolve a próxima fase', async () => {
    assertUnlocked.mockResolvedValue(undefined);
    progressFindUnique.mockResolvedValue(null);
    progressUpsert.mockResolvedValue({
      levelId: 'level-1',
      completed: true,
      attempts: 1,
      updatedAt,
    });

    await expect(service.completeLevel('u1', 'level-1')).resolves.toEqual({
      levelId: 'level-1',
      completed: true,
      attempts: 1,
      updatedAt: '2026-11-29T12:00:00.000Z',
      alreadyCompleted: false,
      nextLevelId: 'level-2',
    });
    expect(progressUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId_levelId: { userId: 'u1', levelId: 'level-1' } },
        create: {
          userId: 'u1',
          levelId: 'level-1',
          completed: true,
          attempts: 1,
        },
        update: { completed: true, attempts: { increment: 1 } },
      }),
    );
  });

  it('soma as mortes mais a vitória às tentativas da fase', async () => {
    assertUnlocked.mockResolvedValue(undefined);
    progressFindUnique.mockResolvedValue({ completed: true });
    progressUpsert.mockResolvedValue({
      levelId: 'level-1',
      completed: true,
      attempts: 9,
      updatedAt,
    });

    const result = await service.completeLevel('u1', 'level-1', 3);

    expect(result.attempts).toBe(9);
    expect(progressUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: {
          userId: 'u1',
          levelId: 'level-1',
          completed: true,
          attempts: 4,
        },
        update: { completed: true, attempts: { increment: 4 } },
      }),
    );
  });

  it('marca a repetição como idempotente sem criar outro registro', async () => {
    assertUnlocked.mockResolvedValue(undefined);
    progressFindUnique.mockResolvedValue({ completed: true });
    progressUpsert.mockResolvedValue({
      levelId: 'level-1',
      completed: true,
      attempts: 2,
      updatedAt,
    });

    const result = await service.completeLevel('u1', 'level-1');

    expect(result.alreadyCompleted).toBe(true);
    expect(progressUpsert).toHaveBeenCalledTimes(1);
  });
});
