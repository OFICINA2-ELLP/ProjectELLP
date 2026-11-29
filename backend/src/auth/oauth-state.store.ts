import { Injectable } from '@nestjs/common';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';
import type { StateStore } from 'passport-oauth2';

export const OAUTH_STATE_COOKIE = 'oauth-state';

const STATE_BYTES = 16;
const STATE_TTL_MS = 10 * 60 * 1000;

type StoreCallback = (err: Error | null, state: string) => void;
type VerifyCallback = (err: Error | null, ok: boolean, state?: string) => void;

/**
 * Protege o fluxo OAuth contra CSRF: o `state` gerado é enviado ao Google e
 * guardado em cookie httpOnly. O callback só é aceito se os dois forem iguais.
 *
 * As sobrecargas seguem a interface StateStore do passport-oauth2; a
 * implementação usa `rest` de propósito para manter `length` baixo e fazer o
 * Passport chamar as versões de 2 argumentos (store) e 3 (verify).
 */
@Injectable()
export class OAuthStateStore implements StateStore {
  store(req: Request, callback: StoreCallback): void;
  store(req: Request, meta: unknown, callback: StoreCallback): void;
  store(req: Request, ...args: unknown[]): void {
    const done = args[args.length - 1] as StoreCallback;
    const state = randomBytes(STATE_BYTES).toString('hex');

    req.res?.cookie(OAUTH_STATE_COOKIE, state, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: STATE_TTL_MS,
      path: '/',
    });

    done(null, state);
  }

  verify(req: Request, state: string, callback: VerifyCallback): void;
  verify(
    req: Request,
    state: string,
    meta: unknown,
    callback: VerifyCallback,
  ): void;
  verify(req: Request, state: string, ...args: unknown[]): void {
    const done = args[args.length - 1] as VerifyCallback;
    const expected: unknown = req.cookies?.[OAUTH_STATE_COOKIE];

    const ok =
      typeof expected === 'string' &&
      typeof state === 'string' &&
      expected.length === state.length &&
      timingSafeEqual(Buffer.from(expected), Buffer.from(state));

    // O state é de uso único: mesmo se a comparação falhar, o cookie é removido.
    req.res?.clearCookie(OAUTH_STATE_COOKIE, { path: '/' });
    done(null, ok, state);
  }
}
