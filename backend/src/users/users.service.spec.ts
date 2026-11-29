import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from './users.service';

describe('UsersService', () => {
  const upsert = jest.fn();
  const prisma = { user: { upsert } } as unknown as PrismaService;
  const service = new UsersService(prisma);

  beforeEach(() => upsert.mockReset());

  it('cria ou atualiza o usuário a partir do perfil Google', async () => {
    upsert.mockResolvedValue({
      id: 'u1',
      email: 'ana@example.com',
      name: 'Ana',
    });

    const result = await service.upsertFromGoogle({
      googleId: 'google-1',
      email: 'ana@example.com',
      name: 'Ana',
    });

    expect(result).toEqual({ id: 'u1', email: 'ana@example.com', name: 'Ana' });
    expect(upsert).toHaveBeenCalledWith({
      where: { googleId: 'google-1' },
      update: { email: 'ana@example.com', name: 'Ana' },
      create: {
        googleId: 'google-1',
        email: 'ana@example.com',
        name: 'Ana',
      },
      select: { id: true, email: true, name: true },
    });
  });
});
