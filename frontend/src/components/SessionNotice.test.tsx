// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LOGIN_MESSAGES } from "@/lib/session";
import SessionNotice from "./SessionNotice";

const motivo = vi.hoisted(() => ({ value: null as string | null }));

vi.mock("next/navigation", () => ({
  useSearchParams: () => ({ get: () => motivo.value }),
}));

afterEach(cleanup);

describe("SessionNotice", () => {
  it("mostra o aviso de sessão expirada", () => {
    motivo.value = "expirada";
    render(<SessionNotice />);
    expect(screen.getByRole("alert").textContent).toBe(LOGIN_MESSAGES.expirada);
  });

  it("não mostra nada sem motivo válido", () => {
    motivo.value = "invalido";
    const { container } = render(<SessionNotice />);
    expect(container.innerHTML).toBe("");
  });
});
