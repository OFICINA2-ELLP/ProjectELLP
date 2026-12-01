import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { SessionUser } from '../auth/session-user';
import { LevelsService } from './levels.service';

@Controller('levels')
export class LevelsController {
  constructor(private readonly levels: LevelsService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  list(@Req() req: Request & { user: SessionUser }) {
    return this.levels.listForUser(req.user.sub);
  }
}
