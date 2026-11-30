import {
  BadRequestException,
  Controller,
  Get,
  Param,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { SessionUser } from '../auth/session-user';
import { ProgressService } from './progress.service';

const LEVEL_ID_PATTERN = /^level-[1-9]\d*$/;

@Controller('progress')
export class ProgressController {
  constructor(private readonly progress: ProgressService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  get(@Req() req: Request & { user: SessionUser }) {
    return this.progress.getForUser(req.user.sub);
  }

  @Put(':levelId')
  @UseGuards(JwtAuthGuard)
  complete(
    @Req() req: Request & { user: SessionUser },
    @Param('levelId') levelId: string,
  ) {
    if (!LEVEL_ID_PATTERN.test(levelId)) {
      throw new BadRequestException('levelId inválido');
    }

    return this.progress.completeLevel(req.user.sub, levelId);
  }
}
