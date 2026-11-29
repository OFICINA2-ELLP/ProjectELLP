/**
 * Regras de sessão do frontend (#6).
 *
 * O backend (NestJS) é a fonte de verdade: ele emite o cookie httpOnly no login
 * com Google e responde `GET /me`. O frontend só pergunta e decide para onde ir.
 * Mantido sem dependências de Next para poder ser testado com a infraestrutura da #38.
 */

export const LOGIN_PATH = "/login";
export const GAME_PATH = "/jogo";

/** Nome do cookie de sessão. O backend (#14) fixa este valor e não o lê de variável de ambiente. */
export const SESSION_COOKIE = "session";

export type LoginReason = "expirada" | "indisponivel";

/** Resultado da consulta `GET /me`: status HTTP, ou "network-error" se a API não respondeu. */
export type MeResult = number | "network-error";

export type AccessDecision = { allow: true } | { allow: false; reason?: LoginReason };

export function decideAccess(hasSessionCookie: boolean, me: MeResult | null): AccessDecision {
  // Ausência de sessão: nem consultamos a API.
  if (!hasSessionCookie || me === null) return { allow: false };

  if (me === 200) return { allow: true };
  // Cookie presente, mas recusado: sessão expirada ou inválida.
  if (me === 401 || me === 403) return { allow: false, reason: "expirada" };
  // Erro de rede ou 5xx: não dá para confirmar a sessão, então nega (fail closed).
  return { allow: false, reason: "indisponivel" };
}

export function loginPath(reason?: LoginReason): string {
  return reason ? `${LOGIN_PATH}?motivo=${reason}` : LOGIN_PATH;
}

export const LOGIN_MESSAGES: Record<LoginReason, string> = {
  expirada: "Sua sessão expirou. Entre novamente para continuar.",
  indisponivel: "Não foi possível verificar sua sessão agora. Tente novamente em instantes.",
};

export function isLoginReason(value: string | null): value is LoginReason {
  return value === "expirada" || value === "indisponivel";
}
