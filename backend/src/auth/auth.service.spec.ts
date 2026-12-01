import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const signAsync = jest.fn();
  const jwt = { signAsync } as unknown as JwtService;
  const service = new AuthService(jwt);

  beforeEach(() => signAsync.mockReset());

  it('assina a sessão com o id do usuário no claim sub', async () => {
    signAsync.mockResolvedValue('jwt-token');

    await expect(
      service.signSession({ id: 'u1', email: 'ana@example.com', name: 'Ana' }),
    ).resolves.toBe('jwt-token');

    expect(signAsync).toHaveBeenCalledWith({
      sub: 'u1',
      email: 'ana@example.com',
      name: 'Ana',
    });
  });
});
