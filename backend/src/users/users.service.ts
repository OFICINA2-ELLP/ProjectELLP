import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface GoogleIdentity {
  googleId: string;
  email: string;
  name: string;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /** Cria o usuário no primeiro login e atualiza nome/e-mail nos seguintes. */
  upsertFromGoogle(identity: GoogleIdentity) {
    return this.prisma.user.upsert({
      where: { googleId: identity.googleId },
      update: { email: identity.email, name: identity.name },
      create: {
        googleId: identity.googleId,
        email: identity.email,
        name: identity.name,
      },
      select: { id: true, email: true, name: true },
    });
  }
}
