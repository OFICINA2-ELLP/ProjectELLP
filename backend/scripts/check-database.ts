import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const EXPECTED_LEVELS = ['level-1', 'level-2', 'level-3', 'level-4'];

async function main(): Promise<void> {
  await prisma.$queryRaw`SELECT 1`;

  const [levels, users, progress] = await Promise.all([
    prisma.level.count(),
    prisma.user.count(),
    prisma.progress.count(),
  ]);

  const catalog = await prisma.level.findMany({
    select: { id: true, order: true },
    orderBy: { order: 'asc' },
  });

  console.log(
    `Conexão OK. levels=${levels} users=${users} progress=${progress}`,
  );

  const catalogOk =
    catalog.length === EXPECTED_LEVELS.length &&
    catalog.every(
      (level, index) =>
        level.id === EXPECTED_LEVELS[index] && level.order === index + 1,
    );

  if (!catalogOk) {
    console.error('Catálogo de fases diferente do esperado:', catalog);
    process.exitCode = 1;
  }
}

main()
  .catch((error: unknown) => {
    console.error('Falha ao conectar no banco:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
