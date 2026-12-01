import { describe, expect, it } from "vitest";
import { decideAccess, isLoginReason, loginPath } from "./session";

describe("RF13 e RNF08 - decideAccess", () => {
  it("nega sem cookie, sem consultar a API", () => {
    expect(decideAccess(false, 200)).toEqual({ allow: false });
  });

  it("nega quando a consulta ainda não foi feita", () => {
    expect(decideAccess(true, null)).toEqual({ allow: false });
  });

  it("permite com cookie e /me 200", () => {
    expect(decideAccess(true, 200)).toEqual({ allow: true });
  });

  it.each([401, 403])("trata /me %i como sessão expirada", (status) => {
    expect(decideAccess(true, status)).toEqual({ allow: false, reason: "expirada" });
  });

  it.each([500, 503, "network-error" as const])("nega com motivo indisponível em %s", (me) => {
    expect(decideAccess(true, me)).toEqual({ allow: false, reason: "indisponivel" });
  });
});

describe("loginPath e isLoginReason", () => {
  it("monta o caminho de login com e sem motivo", () => {
    expect(loginPath()).toBe("/login");
    expect(loginPath("expirada")).toBe("/login?motivo=expirada");
  });

  it("reconhece só os motivos válidos", () => {
    expect(isLoginReason("expirada")).toBe(true);
    expect(isLoginReason("indisponivel")).toBe(true);
    expect(isLoginReason("outro")).toBe(false);
    expect(isLoginReason(null)).toBe(false);
  });
});
