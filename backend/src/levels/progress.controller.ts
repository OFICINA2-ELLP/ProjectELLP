import {
  BadRequestException,
  Body,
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
const MAX_DEATHS = 1000;

/** `deaths` é opcional (clientes antigos não enviam); se vier, precisa ser um inteiro de 0 a 1000. */
function parseDeaths(value: unknown): number {
  if (value === undefined) return 0;
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < 0 ||
    value > MAX_DEATHS
  ) {
    throw new BadRequestException('deaths inválido');
  }
  return value;
}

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
    @Body() body?: { deaths?: unknown },
  ) {
    if (!LEVEL_ID_PATTERN.test(levelId)) {
      throw new BadRequestException('levelId inválido');
    }

    const deaths = parseDeaths(body?.deaths);

    return this.progress.completeLevel(req.user.sub, levelId, deaths);
  }
}
