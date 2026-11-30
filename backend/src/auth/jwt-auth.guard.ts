import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { SessionUser } from './session-user';

export const SESSION_COOKIE = 'session';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context
      .switchToHttp()
      .getRequest<
        Request & { cookies?: Record<string, string>; user?: SessionUser }
      >();

    const cookies = req.cookies as Record<string, string> | undefined;
    const token = cookies?.[SESSION_COOKIE];
    if (!token) throw new UnauthorizedException('Sessão ausente');

    try {
      const payload = await this.jwt.verifyAsync<SessionUser>(token);
      if (!payload.sub) throw new Error('Claim sub ausente');
      req.user = payload;
      return true;
    } catch {
      throw new UnauthorizedException('Sessão inválida ou expirada');
    }
  }
}
