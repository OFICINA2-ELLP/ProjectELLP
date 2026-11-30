import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { JwtAuthGuard } from './jwt-auth.guard';

describe('JwtAuthGuard', () => {
  const verifyAsync = jest.fn();
  const jwt = { verifyAsync } as unknown as JwtService;
  const guard = new JwtAuthGuard(jwt);

  function context(cookies?: Record<string, string>) {
    const req: Record<string, unknown> = { cookies };
    const ctx = {
      switchToHttp: () => ({ getRequest: () => req }),
    } as unknown as ExecutionContext;
    return { req, ctx };
  }

  beforeEach(() => verifyAsync.mockReset());

  it('nega acesso sem cookie de sessão', async () => {
    const { ctx } = context();

    await expect(guard.canActivate(ctx)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(verifyAsync).not.toHaveBeenCalled();
  });

  it('aceita token válido e anexa o usuário à requisição', async () => {
    const payload = { sub: 'u1', email: 'ana@example.com', name: 'Ana' };
    verifyAsync.mockResolvedValue(payload);
    const { req, ctx } = context({ session: 'jwt-token' });

    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(req.user).toEqual(payload);
  });

  it('nega token inválido ou expirado', async () => {
    verifyAsync.mockRejectedValue(new Error('jwt malformed'));
    const { ctx } = context({ session: 'token-invalido' });

    await expect(guard.canActivate(ctx)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
