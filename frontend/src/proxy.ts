import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_SESSION_COOKIE, decideAccess, loginPath, type MeResult } from "@/lib/session";

const API_URL = process.env.API_URL ?? "http://localhost:3001";
const SESSION_COOKIE = process.env.SESSION_COOKIE_NAME ?? DEFAULT_SESSION_COOKIE;
const API_TIMEOUT_MS = 3000;

/**
 * Protege /jogo: sem sessão válida, redireciona ao login antes de renderizar a página.
 * Roda só em /jogo (ver `matcher`), então a consulta ao backend não pesa nas outras rotas.
 */
export async function proxy(request: NextRequest) {
  const hasSessionCookie = request.cookies.has(SESSION_COOKIE);

  let me: MeResult | null = null;
  if (hasSessionCookie) {
    try {
      const response = await fetch(`${API_URL}/me`, {
        headers: { cookie: request.headers.get("cookie") ?? "" },
        cache: "no-store",
        signal: AbortSignal.timeout(API_TIMEOUT_MS),
      });
      me = response.status;
    } catch {
      me = "network-error";
    }
  }

  const decision = decideAccess(hasSessionCookie, me);
  if (decision.allow) return NextResponse.next();

  const redirect = NextResponse.redirect(new URL(loginPath(decision.reason), request.url));
  // Sessão recusada: limpa o cookie velho para não tentar de novo a cada acesso.
  if (decision.reason === "expirada") redirect.cookies.delete(SESSION_COOKIE);
  return redirect;
}

export const config = {
  matcher: ["/jogo/:path*"],
};
