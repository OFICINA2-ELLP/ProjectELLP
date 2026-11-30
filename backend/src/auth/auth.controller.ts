import {
  Controller,
  Get,
  Post,
  Req,
  Res,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { GoogleAuthGuard } from './google-auth.guard';
import { SESSION_COOKIE } from './jwt-auth.guard';
import { OAuthDeniedFilter } from './oauth-denied.filter';

type AuthenticatedRequest = Request & {
  user: { id: string; email: string; name: string };
};

@Controller('auth')
@UseFilters(OAuthDeniedFilter)
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Get('google')
  @UseGuards(GoogleAuthGuard)
  googleLogin(): void {
    // O guard redireciona ao Google; este método nunca é executado.
  }

  @Get('google/callback')
  @UseGuards(GoogleAuthGuard)
  async googleCallback(@Req() req: AuthenticatedRequest, @Res() res: Response) {
    const token = await this.auth.signSession(req.user);

    res.cookie(SESSION_COOKIE, token, this.cookieOptions());
    res.redirect(
      `${this.config.get<string>('FRONTEND_URL') ?? 'http://localhost:3000'}/jogo`,
    );
  }

  @Post('logout')
  logout(@Res() res: Response) {
    res.clearCookie(SESSION_COOKIE, this.cookieOptions());
    res.status(200).json({ ok: true });
  }

  private cookieOptions() {
    return {
      httpOnly: true,
      sameSite: 'lax' as const,
      secure: process.env.NODE_ENV === 'production',
      path: '/',
    };
  }
}
