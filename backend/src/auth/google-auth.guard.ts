import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { Request } from 'express';
import { OAuthDeniedException } from './oauth-denied.filter';

@Injectable()
export class GoogleAuthGuard extends AuthGuard('google') {
  override handleRequest<TUser>(
    err: Error | null,
    user: TUser | undefined | false,
    _info: unknown,
    context: ExecutionContext,
  ): TUser {
    const request = context.switchToHttp().getRequest<Request>();

    // O Google devolve ?error=access_denied quando o usuário cancela.
    // Nesse caso, volta ao login em vez de mostrar um 401 em JSON.
    if (request.query?.error === 'access_denied') {
      throw new OAuthDeniedException();
    }
    if (err) throw err;
    if (!user) throw new UnauthorizedException();
    return user;
  }
}
