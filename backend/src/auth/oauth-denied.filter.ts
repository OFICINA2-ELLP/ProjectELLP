import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';

/** Google cancelou/negou o consentimento: não é uma sessão inválida. */
export class OAuthDeniedException extends UnauthorizedException {
  constructor() {
    super('Login com Google cancelado ou negado');
  }
}

@Catch(OAuthDeniedException)
export class OAuthDeniedFilter implements ExceptionFilter {
  constructor(private readonly config: ConfigService) {}

  catch(_exception: OAuthDeniedException, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const frontend =
      this.config.get<string>('FRONTEND_URL') ?? 'http://localhost:3000';
    response.redirect(`${frontend}/login`);
  }
}
