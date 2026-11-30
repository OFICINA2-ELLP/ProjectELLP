import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { LevelsController } from './levels.controller';
import { LevelsService } from './levels.service';
import { ProgressController } from './progress.controller';
import { ProgressService } from './progress.service';

@Module({
  imports: [AuthModule],
  controllers: [LevelsController, ProgressController],
  providers: [LevelsService, ProgressService],
  exports: [LevelsService, ProgressService],
})
export class LevelsModule {}
