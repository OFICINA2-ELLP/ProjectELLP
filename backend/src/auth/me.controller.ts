import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from './jwt-auth.guard';
import { SessionUser } from './session-user';

/** Consulta de sessão usada pelo proxy do frontend (#6). */
@Controller()
export class MeController {
  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@Req() req: Request & { user: SessionUser }) {
    const { sub, email, name } = req.user;
    return { id: sub, email, name };
  }
}
