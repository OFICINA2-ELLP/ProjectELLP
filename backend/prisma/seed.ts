import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * IDs e ordem precisam ser idênticos ao catálogo do frontend
 * (`frontend/src/game/levels.ts`), usado pelas issues #39 e #43.
 */
const levels = [
  { id: 'level-1', order: 1, name: 'Fase 1' },
  { id: 'level-2', order: 2, name: 'Fase 2' },
  { id: 'level-3', order: 3, name: 'Fase 3' },
  { id: 'level-4', order: 4, name: 'Fase 4' },
];

async function main() {
  for (const level of levels) {
    await prisma.level.upsert({
      where: { id: level.id },
      update: { order: level.order, name: level.name },
      create: level,
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error: unknown) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
