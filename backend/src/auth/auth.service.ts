import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { SessionUser } from './session-user';

@Injectable()
export class AuthService {
  constructor(private readonly jwt: JwtService) {}

  signSession(user: {
    id: string;
    email: string;
    name: string;
  }): Promise<string> {
    const payload: SessionUser = {
      sub: user.id,
      email: user.email,
      name: user.name,
    };
    return this.jwt.signAsync(payload);
  }
}
