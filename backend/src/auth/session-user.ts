/** Dados da sessão JWT. O id do usuário viaja no claim `sub`. */
export interface SessionUser {
  sub: string;
  email: string;
  name: string;
}
