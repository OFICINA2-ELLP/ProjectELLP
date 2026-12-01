import type { ArgumentsHost } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OAuthDeniedException, OAuthDeniedFilter } from './oauth-denied.filter';

describe('OAuthDeniedFilter', () => {
  const run = (frontendUrl?: string) => {
    const redirect = jest.fn();
    const host = {
      switchToHttp: () => ({ getResponse: () => ({ redirect }) }),
    } as unknown as ArgumentsHost;
    const config = { get: () => frontendUrl } as unknown as ConfigService;

    new OAuthDeniedFilter(config).catch(new OAuthDeniedException(), host);
    return redirect;
  };

  it('volta à tela de login do frontend quando o usuário nega o acesso', () => {
    expect(run('https://app.test')).toHaveBeenCalledWith(
      'https://app.test/login',
    );
  });

  it('usa localhost:3000 sem FRONTEND_URL', () => {
    expect(run()).toHaveBeenCalledWith('http://localhost:3000/login');
  });
});
