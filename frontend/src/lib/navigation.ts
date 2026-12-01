import { loginPath } from "./session";

/** Isolado em um módulo para os testes poderem trocar a navegação real por um mock. */
export function redirectToLogin(): void {
  window.location.assign(loginPath("expirada"));
}
