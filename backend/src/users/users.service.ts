import { ConflictException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface GoogleIdentity {
  googleId: string;
  email: string;
  name: string;
}

const EMAIL_IN_USE = 'Este e-mail já está associado a outra conta Google';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /** Cria o usuário no primeiro login e atualiza nome/e-mail nos seguintes. */
  async upsertFromGoogle(identity: GoogleIdentity) {
    const byGoogleId = await this.prisma.user.findUnique({
      where: { googleId: identity.googleId },
      select: { id: true, email: true, name: true },
    });

    if (byGoogleId) {
      return this.prisma.user.update({
        where: { googleId: identity.googleId },
        data: { email: identity.email, name: identity.name },
        select: { id: true, email: true, name: true },
      });
    }

    // Não sobrescreve um usuário existente só porque outro Google ID usa o
    // mesmo e-mail: isso permitiria assumir a conta de outra pessoa.
    const byEmail = await this.prisma.user.findUnique({
      where: { email: identity.email },
      select: { id: true },
    });
    if (byEmail) throw new ConflictException(EMAIL_IN_USE);

    try {
      return await this.prisma.user.create({
        data: {
          googleId: identity.googleId,
          email: identity.email,
          name: identity.name,
        },
        select: { id: true, email: true, name: true },
      });
    } catch (error) {
      // Fecha a janela de corrida entre o findUnique e o create.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(EMAIL_IN_USE);
      }
      throw error;
    }
  }
}
