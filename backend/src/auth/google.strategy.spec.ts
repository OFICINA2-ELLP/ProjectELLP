import { ConfigService } from '@nestjs/config';
import { UnauthorizedException } from '@nestjs/common';
import type { Profile } from 'passport-google-oauth20';
import { GoogleStrategy } from './google.strategy';
import { OAuthStateStore } from './oauth-state.store';
import { UsersService } from '../users/users.service';

describe('GoogleStrategy.validate', () => {
  const upsertFromGoogle = jest.fn();
  const users = { upsertFromGoogle } as unknown as UsersService;
  const config = {
    get: jest.fn().mockReturnValue(undefined),
  } as unknown as ConfigService;
  const strategy = new GoogleStrategy(config, users, new OAuthStateStore());

  beforeEach(() => upsertFromGoogle.mockReset());

  it('cria ou atualiza o usuário com o perfil do Google', async () => {
    upsertFromGoogle.mockResolvedValue({
      id: 'u1',
      email: 'ana@example.com',
      name: 'Ana',
    });

    const profile = {
      id: 'google-1',
      displayName: 'Ana',
      emails: [{ value: 'ana@example.com' }],
    } as Profile;

    await expect(
      strategy.validate('access', 'refresh', profile),
    ).resolves.toEqual({
      id: 'u1',
      email: 'ana@example.com',
      name: 'Ana',
    });
    expect(upsertFromGoogle).toHaveBeenCalledWith({
      googleId: 'google-1',
      email: 'ana@example.com',
      name: 'Ana',
    });
  });

  it('rejeita perfil sem e-mail', async () => {
    const profile = { id: 'google-2', displayName: 'Sem email' } as Profile;

    await expect(strategy.validate('', '', profile)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(upsertFromGoogle).not.toHaveBeenCalled();
  });

  it('rejeita e-mail não verificado pelo Google', async () => {
    const profile = {
      id: 'google-3',
      displayName: 'Não verificado',
      emails: [{ value: 'nao@example.com', verified: false }],
    } as Profile;

    await expect(strategy.validate('', '', profile)).rejects.toThrow(
      /sem e-mail verificado/,
    );
    expect(upsertFromGoogle).not.toHaveBeenCalled();
  });
});
