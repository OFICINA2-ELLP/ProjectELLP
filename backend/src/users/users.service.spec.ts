import { ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from './users.service';

describe('UsersService', () => {
  const findUnique = jest.fn();
  const create = jest.fn();
  const update = jest.fn();
  const prisma = {
    user: { findUnique, create, update },
  } as unknown as PrismaService;
  const service = new UsersService(prisma);
  const identity = {
    googleId: 'google-1',
    email: 'ana@example.com',
    name: 'Ana',
  };

  beforeEach(() => {
    findUnique.mockReset();
    create.mockReset();
    update.mockReset();
  });

  it('atualiza um usuário já vinculado ao Google ID', async () => {
    findUnique.mockResolvedValueOnce({
      id: 'u1',
      email: 'ana@example.com',
      name: 'Ana',
    });
    update.mockResolvedValue({
      id: 'u1',
      email: 'ana@example.com',
      name: 'Ana',
    });

    await expect(service.upsertFromGoogle(identity)).resolves.toEqual({
      id: 'u1',
      email: 'ana@example.com',
      name: 'Ana',
    });
    expect(findUnique).toHaveBeenCalledTimes(1);
    expect(create).not.toHaveBeenCalled();
  });

  it('cria o usuário quando o e-mail ainda não existe', async () => {
    findUnique.mockResolvedValue(null);
    create.mockResolvedValue({
      id: 'u1',
      email: 'ana@example.com',
      name: 'Ana',
    });

    await expect(service.upsertFromGoogle(identity)).resolves.toEqual({
      id: 'u1',
      email: 'ana@example.com',
      name: 'Ana',
    });
    expect(create).toHaveBeenCalledWith({
      data: identity,
      select: { id: true, email: true, name: true },
    });
  });

  it('recusa outro Google ID que use o mesmo e-mail', async () => {
    findUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 'outro-usuario' });

    await expect(service.upsertFromGoogle(identity)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(create).not.toHaveBeenCalled();
  });
});
