import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { LevelsService } from './levels.service';

export interface ProgressItem {
  levelId: string;
  completed: boolean;
  updatedAt: string;
}

export interface ProgressResponse {
  items: ProgressItem[];
  summary: {
    completed: number;
    total: number;
    currentLevelId: string | null;
  };
}

export interface CompletedLevelResponse extends ProgressItem {
  alreadyCompleted: boolean;
  nextLevelId: string | null;
}

@Injectable()
export class ProgressService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly levels: LevelsService,
  ) {}

  async getForUser(userId: string): Promise<ProgressResponse> {
    const [records, catalog] = await Promise.all([
      this.prisma.progress.findMany({
        where: { userId },
        select: { levelId: true, completed: true, updatedAt: true },
        orderBy: { level: { order: 'asc' } },
      }),
      this.levels.listForUser(userId),
    ]);

    return {
      items: records.map((record) => ({
        levelId: record.levelId,
        completed: record.completed,
        updatedAt: record.updatedAt.toISOString(),
      })),
      summary: {
        completed: catalog.filter((level) => level.status === 'completed')
          .length,
        total: catalog.length,
        currentLevelId:
          catalog.find((level) => level.status === 'unlocked')?.id ?? null,
      },
    };
  }

  /** Upsert pela chave (userId, levelId): repetir a conclusão não duplica. */
  async completeLevel(
    userId: string,
    levelId: string,
  ): Promise<CompletedLevelResponse> {
    await this.levels.assertUnlocked(userId, levelId);

    const previous = await this.prisma.progress.findUnique({
      where: { userId_levelId: { userId, levelId } },
      select: { completed: true },
    });

    const record = await this.prisma.progress.upsert({
      where: { userId_levelId: { userId, levelId } },
      create: { userId, levelId, completed: true },
      update: { completed: true },
      select: { levelId: true, completed: true, updatedAt: true },
    });

    const catalog = await this.levels.listForUser(userId);

    return {
      levelId: record.levelId,
      completed: record.completed,
      updatedAt: record.updatedAt.toISOString(),
      alreadyCompleted: previous?.completed ?? false,
      nextLevelId:
        catalog.find((level) => level.status === 'unlocked')?.id ?? null,
    };
  }
}
