// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { redirectToLogin } from "../lib/navigation";
import { UnauthorizedError, fetchPerformance, type Performance } from "../lib/progress-api";
import PerformanceSummary from "./PerformanceSummary";

vi.mock("../lib/progress-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/progress-api")>()),
  fetchPerformance: vi.fn(),
}));

vi.mock("../lib/navigation", () => ({ redirectToLogin: vi.fn() }));

const fetchMock = vi.mocked(fetchPerformance);

/** O que o servidor devolve para quem concluiu a Fase 1 e jogou a Fase 2. */
const SAVED: Performance = {
  completed: 1,
  total: 4,
  totalAttempts: 6,
  items: [
    { levelId: "level-1", completed: true, attempts: 4, updatedAt: "2026-11-29T12:00:00.000Z" },
    { levelId: "level-2", completed: false, attempts: 2, updatedAt: "2026-11-29T13:00:00.000Z" },
  ],
};

const EMPTY: Performance = { completed: 0, total: 4, totalAttempts: 0, items: [] };

beforeEach(() => {
  vi.resetAllMocks();
});

afterEach(cleanup);

describe("PerformanceSummary", () => {
  it("mostra o carregamento e depois fases concluídas e tentativas por fase", async () => {
    fetchMock.mockResolvedValue(SAVED);
    render(<PerformanceSummary />);

    expect(screen.getByText("Carregando seu desempenho…")).toBeTruthy();

    expect(await screen.findByText("1 de 4")).toBeTruthy();
    expect(screen.getByText("6")).toBeTruthy();
    expect(screen.getByText("Concluída · 4 tentativas")).toBeTruthy();
    expect(screen.getByText("Não concluída · 2 tentativas")).toBeTruthy();
    // Fases sem registro aparecem sem tentativas.
    expect(screen.getAllByText("Não concluída · 0 tentativas")).toHaveLength(2);
  });

  it("usa o singular para uma tentativa", async () => {
    fetchMock.mockResolvedValue({
      ...SAVED,
      totalAttempts: 1,
      items: [{ levelId: "level-1", completed: true, attempts: 1, updatedAt: null }],
    });
    render(<PerformanceSummary />);

    expect(await screen.findByText("Concluída · 1 tentativa")).toBeTruthy();
  });

  it("sem nenhuma fase concluída nem tentativa, mostra o estado vazio", async () => {
    fetchMock.mockResolvedValue(EMPTY);
    render(<PerformanceSummary />);

    expect(await screen.findByText(/ainda não concluiu nenhuma fase/)).toBeTruthy();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("erro ao carregar mostra alerta e permite tentar novamente", async () => {
    fetchMock.mockRejectedValueOnce(new Error("falha de rede")).mockResolvedValueOnce(SAVED);
    const u = userEvent.setup();
    render(<PerformanceSummary />);

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Não foi possível carregar seu desempenho");

    await u.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(await screen.findByText("1 de 4")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("sessão expirada redireciona ao login sem mostrar erro", async () => {
    fetchMock.mockRejectedValue(new UnauthorizedError());
    render(<PerformanceSummary />);

    await vi.waitFor(() => expect(redirectToLogin).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("novo login: os dados persistidos reaparecem em uma tela nova", async () => {
    // O servidor guarda o desempenho; a tela é montada de novo e lê tudo outra vez.
    fetchMock.mockResolvedValue(SAVED);

    const first = render(<PerformanceSummary />);
    expect(await screen.findByText("Concluída · 4 tentativas")).toBeTruthy();
    first.unmount();

    render(<PerformanceSummary />);
    expect(screen.getByText("Carregando seu desempenho…")).toBeTruthy();
    expect(await screen.findByText("Concluída · 4 tentativas")).toBeTruthy();
    expect(screen.getByText("1 de 4")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
