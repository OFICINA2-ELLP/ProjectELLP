import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import {
  envValidationOptions,
  envValidationSchema,
} from './config/env.validation';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { PhasesModule } from './phases/phases.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: envValidationSchema,
      validationOptions: envValidationOptions,
    }),
    HealthModule,
    AuthModule,
    UsersModule,
    PhasesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
