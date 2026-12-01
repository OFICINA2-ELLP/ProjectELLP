// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LEVELS } from "../game/levels";
import { redirectToLogin } from "../lib/navigation";
import {
  UnauthorizedError,
  fetchLevelProgress,
  fetchPerformance,
  saveCompletion,
  type LevelStatus,
} from "../lib/progress-api";
import GameProgression from "./GameProgression";

// O Canvas real não roda no jsdom: este dublê só expõe um botão para "vencer a fase".
vi.mock("./GameCanvas", () => ({
  default: ({
    level,
    onWin,
  }: {
    level: { id: string; name: string };
    onWin?: (result: { level: unknown; deaths: number }) => void;
  }) => (
    <div data-testid="canvas">
      <span>Jogando {level.name}</span>
      <button type="button" onClick={() => onWin?.({ level, deaths: 2 })}>
        Vencer a fase
      </button>
    </div>
  ),
}));

vi.mock("../lib/progress-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/progress-api")>()),
  fetchLevelProgress: vi.fn(),
  fetchPerformance: vi.fn(),
  saveCompletion: vi.fn(),
}));

vi.mock("../lib/navigation", () => ({ redirectToLogin: vi.fn() }));

const fetchMock = vi.mocked(fetchLevelProgress);
const saveMock = vi.mocked(saveCompletion);
const performanceMock = vi.mocked(fetchPerformance);

/** Resposta do servidor: situação das fases na ordem do catálogo; as demais ficam bloqueadas. */
const serverLevels = (...statuses: LevelStatus[]) =>
  LEVELS.map((level, index) => ({ id: level.id, status: statuses[index] ?? "locked" }));

const FIRST_ACCESS = serverLevels("unlocked");
const AFTER_LEVEL_1 = serverLevels("completed", "unlocked");

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

const levelButton = (number: number) =>
  screen.getByRole("button", { name: new RegExp(`^Fase ${number}`) });

const user = () => userEvent.setup();

async function openLevel1AndWin(u: ReturnType<typeof user>) {
  await screen.findByRole("heading", { name: "Escolha uma fase" });
  await u.click(levelButton(1));
  await u.click(screen.getByRole("button", { name: "Vencer a fase" }));
}

beforeEach(() => {
  vi.resetAllMocks();
  saveMock.mockResolvedValue(undefined);
  performanceMock.mockResolvedValue({ completed: 0, total: 4, totalAttempts: 0, items: [] });
});

afterEach(cleanup);

describe("GameProgression", () => {
  it("no primeiro acesso, só a Fase 1 está liberada", async () => {
    fetchMock.mockResolvedValue(FIRST_ACCESS);
    render(<GameProgression />);

    expect(screen.getByText("Carregando suas fases…")).toBeTruthy();
    await screen.findByRole("heading", { name: "Escolha uma fase" });

    expect((levelButton(1) as HTMLButtonElement).disabled).toBe(false);
    for (const number of [2, 3, 4]) {
      expect((levelButton(number) as HTMLButtonElement).disabled).toBe(true);
    }
    expect(screen.getByText("Bloqueada · conclua a Fase 1")).toBeTruthy();
  });

  it("uma fase bloqueada não abre o jogo", async () => {
    fetchMock.mockResolvedValue(FIRST_ACCESS);
    const u = user();
    render(<GameProgression />);
    await screen.findByRole("heading", { name: "Escolha uma fase" });

    await u.click(levelButton(2));

    expect(screen.queryByTestId("canvas")).toBeNull();
  });

  it("fase que o servidor não listou continua bloqueada", async () => {
    fetchMock.mockResolvedValue([]);
    render(<GameProgression />);
    await screen.findByRole("heading", { name: "Escolha uma fase" });

    for (const number of [1, 2, 3, 4]) {
      expect((levelButton(number) as HTMLButtonElement).disabled).toBe(true);
    }
  });

  it("envia a conclusão uma vez e só libera a Fase 2 depois que o servidor confirma", async () => {
    const saving = deferred<void>();
    fetchMock.mockResolvedValueOnce(FIRST_ACCESS).mockResolvedValueOnce(AFTER_LEVEL_1);
    saveMock.mockReturnValueOnce(saving.promise);
    const u = user();
    render(<GameProgression />);

    await openLevel1AndWin(u);

    // Enquanto o servidor não responde: salvando, sem botão da próxima fase.
    expect(await screen.findByText("Salvando seu progresso…")).toBeTruthy();
    expect(saveMock).toHaveBeenCalledTimes(1);
    expect(saveMock).toHaveBeenCalledWith("level-1", 2);
    expect(screen.queryByRole("button", { name: /Ir para a Fase 2/ })).toBeNull();

    saving.resolve();

    await u.click(await screen.findByRole("button", { name: "Ir para a Fase 2" }));
    expect(screen.getByText("Jogando Fase 2")).toBeTruthy();
    expect(saveMock).toHaveBeenCalledTimes(1);
  });

  it("mostra erro de gravação, mantém a Fase 2 bloqueada e permite tentar novamente", async () => {
    saveMock.mockRejectedValueOnce(new Error("falha de rede")).mockResolvedValueOnce(undefined);
    fetchMock.mockResolvedValueOnce(FIRST_ACCESS).mockResolvedValueOnce(AFTER_LEVEL_1);
    const u = user();
    render(<GameProgression />);

    await openLevel1AndWin(u);

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Não foi possível salvar seu progresso");
    expect(screen.queryByRole("button", { name: /Ir para a Fase 2/ })).toBeNull();

    await u.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(await screen.findByRole("button", { name: "Ir para a Fase 2" })).toBeTruthy();
    expect(saveMock).toHaveBeenCalledTimes(2);
    expect(saveMock).toHaveBeenNthCalledWith(1, "level-1", 2);
    expect(saveMock).toHaveBeenNthCalledWith(2, "level-1", 2);
  });

  it("se só a releitura falhou, tentar novamente não envia a conclusão de novo", async () => {
    fetchMock
      .mockResolvedValueOnce(FIRST_ACCESS)
      .mockRejectedValueOnce(new Error("falha de rede"))
      .mockResolvedValueOnce(AFTER_LEVEL_1);
    const u = user();
    render(<GameProgression />);

    await openLevel1AndWin(u);
    await screen.findByRole("alert");
    await u.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(await screen.findByRole("button", { name: "Ir para a Fase 2" })).toBeTruthy();
    expect(saveMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("mostra o resumo de desempenho na tela de seleção", async () => {
    fetchMock.mockResolvedValue(AFTER_LEVEL_1);
    performanceMock.mockResolvedValue({
      completed: 1,
      total: 4,
      totalAttempts: 3,
      items: [{ levelId: "level-1", completed: true, attempts: 3, updatedAt: null }],
    });
    render(<GameProgression />);

    expect(await screen.findByText("1 de 4")).toBeTruthy();
  });

  it("o erro de gravação continua visível ao voltar às fases e a Fase 2 segue bloqueada", async () => {
    saveMock.mockRejectedValueOnce(new Error("falha de rede"));
    fetchMock.mockResolvedValue(FIRST_ACCESS);
    const u = user();
    render(<GameProgression />);

    await openLevel1AndWin(u);
    await screen.findByRole("alert");
    await u.click(screen.getByRole("button", { name: /Voltar às fases/ }));

    expect(screen.getByRole("heading", { name: "Escolha uma fase" })).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toContain("Não foi possível salvar");
    expect((levelButton(2) as HTMLButtonElement).disabled).toBe(true);
  });

  it("retomada: quem já concluiu a Fase 1 volta com a Fase 2 liberada", async () => {
    fetchMock.mockResolvedValue(AFTER_LEVEL_1);
    const u = user();
    render(<GameProgression />);
    await screen.findByRole("heading", { name: "Escolha uma fase" });

    expect(levelButton(1).textContent).toContain("Concluída");
    expect((levelButton(2) as HTMLButtonElement).disabled).toBe(false);
    expect(levelButton(2).textContent).toContain("Continuar");
    expect((levelButton(3) as HTMLButtonElement).disabled).toBe(true);

    await u.click(levelButton(2));
    expect(screen.getByText("Jogando Fase 2")).toBeTruthy();
  });

  it("depois de concluir a última fase não oferece próxima fase", async () => {
    fetchMock
      .mockResolvedValueOnce(serverLevels("completed", "completed", "completed", "unlocked"))
      .mockResolvedValueOnce(serverLevels("completed", "completed", "completed", "completed"));
    const u = user();
    render(<GameProgression />);
    await screen.findByRole("heading", { name: "Escolha uma fase" });

    await u.click(levelButton(4));
    await u.click(screen.getByRole("button", { name: "Vencer a fase" }));

    expect(await screen.findByText("Progresso salvo.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Ir para a/ })).toBeNull();
  });

  it("rejogar uma fase concluída oferece a próxima liberada, não a seguinte na ordem", async () => {
    fetchMock.mockResolvedValue(serverLevels("completed", "completed", "completed", "unlocked"));
    const u = user();
    render(<GameProgression />);
    await screen.findByRole("heading", { name: "Escolha uma fase" });

    await u.click(levelButton(2));
    await u.click(screen.getByRole("button", { name: "Vencer a fase" }));

    expect(await screen.findByRole("button", { name: "Ir para a Fase 4" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Ir para a Fase 3" })).toBeNull();
  });

  it("voltar às fases leva à tela de seleção", async () => {
    fetchMock.mockResolvedValue(AFTER_LEVEL_1);
    const u = user();
    render(<GameProgression />);
    await screen.findByRole("heading", { name: "Escolha uma fase" });

    await u.click(levelButton(1));
    await u.click(screen.getByRole("button", { name: /Voltar às fases/ }));

    expect(screen.getByRole("heading", { name: "Escolha uma fase" })).toBeTruthy();
    expect(screen.queryByTestId("canvas")).toBeNull();
  });

  it("erro ao carregar as fases permite tentar novamente", async () => {
    fetchMock.mockRejectedValueOnce(new Error("falha")).mockResolvedValueOnce(FIRST_ACCESS);
    const u = user();
    render(<GameProgression />);

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Não foi possível carregar suas fases");

    await u.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(await screen.findByRole("heading", { name: "Escolha uma fase" })).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("sessão expirada ao carregar redireciona ao login", async () => {
    fetchMock.mockRejectedValue(new UnauthorizedError());
    render(<GameProgression />);

    await waitFor(() => expect(redirectToLogin).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("sessão expirada ao salvar redireciona ao login", async () => {
    fetchMock.mockResolvedValue(FIRST_ACCESS);
    saveMock.mockRejectedValue(new UnauthorizedError());
    const u = user();
    render(<GameProgression />);

    await openLevel1AndWin(u);

    await waitFor(() => expect(redirectToLogin).toHaveBeenCalledTimes(1));
    expect(screen.queryByText("Progresso salvo.")).toBeNull();
  });
});
