import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { LevelCatalogItem, LevelStatus } from './level-catalog-item';

/**
 * Catálogo com a situação de cada fase para um único usuário.
 *
 * A primeira fase do seed sempre vem liberada; as demais só são liberadas
 * quando todas as anteriores foram concluídas por esse mesmo usuário.
 */
@Injectable()
export class LevelsService {
  constructor(private readonly prisma: PrismaService) {}

  async listForUser(userId: string): Promise<LevelCatalogItem[]> {
    const [levels, progress] = await Promise.all([
      this.prisma.level.findMany({ orderBy: { order: 'asc' } }),
      this.prisma.progress.findMany({
        where: { userId },
        select: { levelId: true, completed: true },
      }),
    ]);

    const completedIds = new Set(
      progress.filter((item) => item.completed).map((item) => item.levelId),
    );

    return levels.map((level, index) => {
      const isCompleted = completedIds.has(level.id);
      const isUnlocked =
        isCompleted ||
        levels.slice(0, index).every((earlier) => completedIds.has(earlier.id));
      const status: LevelStatus = isCompleted
        ? 'completed'
        : isUnlocked
          ? 'unlocked'
          : 'locked';

      return {
        id: level.id,
        order: level.order,
        name: level.name,
        status,
      };
    });
  }

  /** Bloqueia a gravação de uma fase inexistente ou ainda não liberada. */
  async assertUnlocked(userId: string, levelId: string): Promise<void> {
    const catalog = await this.listForUser(userId);
    const level = catalog.find((item) => item.id === levelId);

    if (!level) {
      throw new NotFoundException(`Fase ${levelId} não encontrada`);
    }
    if (level.status === 'locked') {
      throw new ForbiddenException(
        'Fase bloqueada: conclua a fase anterior antes de continuar',
      );
    }
  }
}
