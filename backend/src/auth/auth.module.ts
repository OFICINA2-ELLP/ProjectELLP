import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule, JwtSignOptions } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { GoogleAuthGuard } from './google-auth.guard';
import { GoogleStrategy } from './google.strategy';
import { JwtAuthGuard } from './jwt-auth.guard';
import { MeController } from './me.controller';
import { OAuthDeniedFilter } from './oauth-denied.filter';
import { OAuthStateStore } from './oauth-state.store';

@Module({
  imports: [
    UsersModule,
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>('JWT_SECRET') ?? 'dev-only-change-me';

        // O ConfigModule já valida o env no boot; esta checagem explicita que
        // o fallback existe apenas para desenvolvimento/teste.
        if (
          config.get<string>('NODE_ENV') === 'production' &&
          (!secret ||
            secret.length < 32 ||
            [
              'dev-only-change-me',
              'troque-por-um-texto-longo-e-aleatorio',
            ].includes(secret))
        ) {
          throw new Error(
            'JWT_SECRET inválido em produção: use um segredo aleatório com pelo menos 32 caracteres',
          );
        }

        return {
          secret,
          signOptions: {
            expiresIn: (config.get<string>('JWT_EXPIRES_IN') ??
              '1d') as JwtSignOptions['expiresIn'],
          },
        };
      },
    }),
  ],
  controllers: [AuthController, MeController],
  providers: [
    AuthService,
    GoogleStrategy,
    OAuthStateStore,
    OAuthDeniedFilter,
    JwtAuthGuard,
    GoogleAuthGuard,
  ],
  exports: [AuthService, JwtAuthGuard, JwtModule],
})
export class AuthModule {}
