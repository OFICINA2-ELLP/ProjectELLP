import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy } from 'passport-google-oauth20';
import { UsersService } from '../users/users.service';
import { OAuthStateStore } from './oauth-state.store';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(
    config: ConfigService,
    private readonly users: UsersService,
    store: OAuthStateStore,
  ) {
    super({
      // Placeholders permitem iniciar a app sem credenciais (health/me/livetests).
      // O login real exige GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET no .env.
      clientID:
        config.get<string>('GOOGLE_CLIENT_ID') ?? 'missing-google-client-id',
      clientSecret:
        config.get<string>('GOOGLE_CLIENT_SECRET') ??
        'missing-google-client-secret',
      callbackURL:
        config.get<string>('GOOGLE_CALLBACK_URL') ??
        'http://localhost:3001/auth/google/callback',
      scope: ['email', 'profile'],
      state: true,
      store,
    });
  }

  async validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
  ) {
    const email = profile.emails?.[0]?.value;
    if (!email) {
      throw new UnauthorizedException('Conta Google sem e-mail verificado');
    }

    return this.users.upsertFromGoogle({
      googleId: profile.id,
      email,
      name: profile.displayName || email,
    });
  }
}
