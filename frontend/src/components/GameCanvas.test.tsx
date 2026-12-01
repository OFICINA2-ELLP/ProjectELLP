// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Level, Question } from "@/game/types";
import GameCanvas from "./GameCanvas";

const QUESTION: Question = {
  prompt: "Quanto é 1 + 1?",
  options: ["1", "2", "3"],
  correctIndex: 1,
};

vi.mock("@/game/questions", () => ({ createQuestionPicker: () => () => QUESTION }));

// Sala aberta 200x100; jogador de 20 px a 100 px/s, então 1 quadro de 50 ms = 5 px.
function makeLevel(overrides: Partial<Level> = {}): Level {
  return {
    id: "level-test",
    name: "Fase de teste",
    width: 200,
    height: 100,
    playerSize: 20,
    playerSpeed: 100,
    start: { x: 30, y: 50 },
    startZone: { x: 0, y: 0, w: 60, h: 100 },
    goalZone: { x: 150, y: 0, w: 50, h: 100 },
    walls: [],
    enemies: [],
    coins: [],
    ...overrides,
  };
}

// Longe do início (x=30), para que voltar ao início não reabra a pergunta.
const COIN = { x: 60, y: 50, radius: 8 };
const FRAME_MS = 50;

// requestAnimationFrame e performance.now controlados à mão: cada tick() é um quadro.
let frames: Map<number, FrameRequestCallback>;
let nextFrameId: number;
let clock: number;
let strokeRect: ReturnType<typeof vi.fn>;

function tick(times = 1) {
  for (let i = 0; i < times; i++) {
    clock += FRAME_MS;
    const pending = [...frames.entries()];
    frames.clear();
    act(() => pending.forEach(([, callback]) => callback(clock)));
  }
}

/** Posição (canto superior esquerdo) do jogador no último quadro desenhado. */
function playerPosition() {
  const [x, y] = strokeRect.mock.calls.at(-1) as number[];
  return { x, y };
}

function press(key: string) {
  fireEvent.keyDown(window, { key });
}
function release(key: string) {
  fireEvent.keyUp(window, { key });
}

beforeEach(() => {
  frames = new Map();
  nextFrameId = 0;
  clock = 1000;
  strokeRect = vi.fn();

  vi.spyOn(performance, "now").mockImplementation(() => clock);
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    frames.set(++nextFrameId, callback);
    return nextFrameId;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));

  // jsdom não tem Canvas: qualquer método vira função vazia, exceto strokeRect (o jogador).
  const context = new Proxy({} as Record<string, unknown>, {
    get: (store, prop: string) => (prop === "strokeRect" ? strokeRect : (store[prop] ?? vi.fn())),
    set: (store, prop: string, value) => {
      store[prop] = value;
      return true;
    },
  });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    context as unknown as CanvasRenderingContext2D,
  );
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("GameCanvas - painel (RF08)", () => {
  it("mostra o nome da fase, moedas coletadas e mortes", () => {
    render(<GameCanvas level={makeLevel({ coins: [COIN, { ...COIN, x: 100 }] })} />);
    tick();

    expect(screen.getAllByText("Fase de teste").length).toBeGreaterThan(0);
    expect(screen.getByText("Moedas: 0/2")).toBeTruthy();
    expect(screen.getByText("Mortes: 0")).toBeTruthy();
  });

  it("expõe o mapa com um rótulo acessível e as instruções de controle", () => {
    render(<GameCanvas level={makeLevel()} />);
    expect(screen.getByLabelText("Mapa do jogo")).toBeTruthy();
    expect(screen.getByText(/Setas ou WASD para mover/)).toBeTruthy();
  });
});

describe("GameCanvas - teclado (RF03)", () => {
  it("move com as setas", () => {
    render(<GameCanvas level={makeLevel()} />);
    tick();
    const origin = playerPosition();

    press("ArrowRight");
    tick(2);
    expect(playerPosition().x).toBeCloseTo(origin.x + 10);
    release("ArrowRight");

    press("ArrowDown");
    tick(2);
    expect(playerPosition().y).toBeCloseTo(origin.y + 10);
    release("ArrowDown");

    press("ArrowLeft");
    tick(1);
    expect(playerPosition().x).toBeCloseTo(origin.x + 5);
    release("ArrowLeft");

    press("ArrowUp");
    tick(1);
    expect(playerPosition().y).toBeCloseTo(origin.y + 5);
  });

  it.each([
    ["d", { x: 5, y: 0 }],
    ["a", { x: -5, y: 0 }],
    ["s", { x: 0, y: 5 }],
    ["w", { x: 0, y: -5 }],
  ])("move com a tecla %s", (key, delta) => {
    render(<GameCanvas level={makeLevel()} />);
    tick();
    const origin = playerPosition();

    press(key);
    tick();

    expect(playerPosition().x).toBeCloseTo(origin.x + delta.x);
    expect(playerPosition().y).toBeCloseTo(origin.y + delta.y);
  });

  it("aceita letra maiúscula (Caps Lock)", () => {
    render(<GameCanvas level={makeLevel()} />);
    tick();
    const origin = playerPosition();

    press("D");
    tick();

    expect(playerPosition().x).toBeCloseTo(origin.x + 5);
  });

  it("para ao soltar a tecla", () => {
    render(<GameCanvas level={makeLevel()} />);
    tick();
    press("ArrowRight");
    tick();
    release("ArrowRight");
    const stopped = playerPosition();

    tick(3);

    expect(playerPosition()).toEqual(stopped);
  });

  it("para ao perder o foco da janela", () => {
    render(<GameCanvas level={makeLevel()} />);
    tick();
    press("ArrowRight");
    tick();
    fireEvent.blur(window);
    const stopped = playerPosition();

    tick(3);

    expect(playerPosition()).toEqual(stopped);
  });

  it("teclas opostas se anulam", () => {
    render(<GameCanvas level={makeLevel()} />);
    tick();
    const origin = playerPosition();

    press("ArrowLeft");
    press("ArrowRight");
    tick(2);

    expect(playerPosition()).toEqual(origin);
  });

  it("combina duas direções na diagonal", () => {
    render(<GameCanvas level={makeLevel()} />);
    tick();
    const origin = playerPosition();

    press("ArrowRight");
    press("ArrowDown");
    tick();

    const moved = Math.hypot(playerPosition().x - origin.x, playerPosition().y - origin.y);
    expect(moved).toBeCloseTo(5);
    expect(playerPosition().x).toBeGreaterThan(origin.x);
    expect(playerPosition().y).toBeGreaterThan(origin.y);
  });

  it("ignora teclas que não são do jogo", () => {
    render(<GameCanvas level={makeLevel()} />);
    tick();
    const origin = playerPosition();

    press("x");
    tick(2);

    expect(playerPosition()).toEqual(origin);
  });

  it("impede a rolagem da página ao usar as setas", () => {
    render(<GameCanvas level={makeLevel()} />);
    const arrow = new KeyboardEvent("keydown", { key: "ArrowDown", cancelable: true });
    const other = new KeyboardEvent("keydown", { key: "x", cancelable: true });

    window.dispatchEvent(arrow);
    window.dispatchEvent(other);

    expect(arrow.defaultPrevented).toBe(true);
    expect(other.defaultPrevented).toBe(false);
  });

  it("não deixa o jogador sair do mapa (RF09)", () => {
    render(<GameCanvas level={makeLevel()} />);
    tick();
    press("ArrowLeft");

    tick(20);

    expect(playerPosition().x).toBeGreaterThanOrEqual(0);
  });

  it("remove os ouvintes de teclado ao desmontar", () => {
    const { unmount } = render(<GameCanvas level={makeLevel()} />);
    tick();
    unmount();

    expect(frames.size).toBe(0);
    expect(() => press("ArrowRight")).not.toThrow();
  });
});

describe("GameCanvas - colisão com inimigo (RF05, RF10)", () => {
  const withEnemy = makeLevel({ enemies: [{ x: 60, y: 50, radius: 10 }] });

  it("avisa, soma a morte e volta ao início", () => {
    render(<GameCanvas level={withEnemy} />);
    tick();
    const origin = playerPosition();

    press("ArrowRight");
    tick(3);

    expect(screen.getByText("Você bateu em um inimigo. Tente de novo!")).toBeTruthy();
    expect(screen.getByText("Mortes: 1")).toBeTruthy();
    expect(playerPosition().x).toBeLessThan(origin.x + 10);
  });

  it("o aviso some depois de 3 segundos", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    render(<GameCanvas level={withEnemy} />);
    tick();
    press("ArrowRight");
    tick(3);
    expect(screen.queryByText(/Você bateu em um inimigo/)).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(screen.queryByText(/Você bateu em um inimigo/)).toBeNull();
  });
});

describe("GameCanvas - moedas e perguntas (RF06, RF07)", () => {
  const withCoin = makeLevel({ coins: [COIN] });

  function touchCoin() {
    tick();
    press("ArrowRight");
    tick(3);
    release("ArrowRight");
  }

  it("tocar a moeda abre a pergunta com as opções", () => {
    render(<GameCanvas level={withCoin} />);
    touchCoin();

    expect(screen.getByText("Quanto é 1 + 1?")).toBeTruthy();
    expect(screen.getByText("Responda para continuar")).toBeTruthy();
    ["1", "2", "3"].forEach((option) =>
      expect(screen.getByRole("button", { name: option })).toBeTruthy(),
    );
  });

  it("congela o jogador enquanto a pergunta está aberta", () => {
    render(<GameCanvas level={withCoin} />);
    touchCoin();
    const frozen = playerPosition();

    press("ArrowRight");
    tick(3);

    expect(playerPosition()).toEqual(frozen);
  });

  it("resposta correta coleta a moeda e inicia a contagem regressiva", () => {
    render(<GameCanvas level={withCoin} />);
    touchCoin();

    fireEvent.click(screen.getByRole("button", { name: "2" }));
    tick();

    expect(screen.getByText("Moedas: 1/1")).toBeTruthy();
    expect(screen.getByText("Resposta correta! Prepare-se…")).toBeTruthy();
    expect(screen.getByText("3")).toBeTruthy();
    expect(screen.queryByText("Quanto é 1 + 1?")).toBeNull();
    expect(screen.queryByText(/Resposta incorreta/)).toBeNull();
  });

  it("a contagem de 3 s termina e o jogo retoma", () => {
    render(<GameCanvas level={withCoin} />);
    touchCoin();
    fireEvent.click(screen.getByRole("button", { name: "2" }));
    tick();

    tick(30);
    expect(screen.getByText("2")).toBeTruthy();

    tick(40);
    expect(screen.queryByText("Resposta correta! Prepare-se…")).toBeNull();

    const resumed = playerPosition();
    press("ArrowLeft");
    tick();
    expect(playerPosition().x).toBeLessThan(resumed.x);
  });

  it("resposta incorreta volta ao início, soma a morte e a moeda continua", () => {
    render(<GameCanvas level={withCoin} />);
    touchCoin();

    fireEvent.click(screen.getByRole("button", { name: "1" }));
    tick();

    expect(screen.getByText("Resposta incorreta. Você voltou ao início.")).toBeTruthy();
    expect(screen.getByText("Mortes: 1")).toBeTruthy();
    expect(screen.getByText("Moedas: 0/1")).toBeTruthy();
    expect(screen.queryByText("Quanto é 1 + 1?")).toBeNull();
    expect(playerPosition().x).toBeCloseTo(withCoin.start.x - withCoin.playerSize / 2);
  });

  it("depois de errar, tocar a moeda de novo abre outra pergunta", () => {
    render(<GameCanvas level={withCoin} />);
    touchCoin();
    fireEvent.click(screen.getByRole("button", { name: "1" }));
    tick();

    press("ArrowRight");
    tick(3);

    expect(screen.getByText("Quanto é 1 + 1?")).toBeTruthy();
  });
});

describe("GameCanvas - vitória (RF11)", () => {
  // O jogador já nasce dentro da zona final.
  const inGoal = { start: { x: 170, y: 50 } };

  it("sem moedas pendentes, mostra 'Fase concluída!' e avisa onWin uma vez", () => {
    const level = makeLevel(inGoal);
    const onWin = vi.fn();
    render(<GameCanvas level={level} onWin={onWin} />);

    tick(3);

    expect(screen.getByText("Fase concluída!")).toBeTruthy();
    // O número de mortes aparece no painel e na tela de vitória.
    expect(screen.getAllByText("Mortes: 0")).toHaveLength(2);
    expect(onWin).toHaveBeenCalledTimes(1);
    expect(onWin).toHaveBeenCalledWith({ level, deaths: 0 });
  });

  it("com moeda pendente, chegar à zona final não conclui a fase", () => {
    const onWin = vi.fn();
    render(<GameCanvas level={makeLevel({ ...inGoal, coins: [{ x: 90, y: 20, radius: 5 }] })} onWin={onWin} />);

    tick(3);

    expect(screen.queryByText("Fase concluída!")).toBeNull();
    expect(onWin).not.toHaveBeenCalled();
  });

  it("funciona sem a função onWin", () => {
    render(<GameCanvas level={makeLevel(inGoal)} />);
    tick(2);
    expect(screen.getByText("Fase concluída!")).toBeTruthy();
  });
});

describe("GameCanvas - reinício (RF12)", () => {
  it("o botão 'Jogar novamente' reinicia depois de vencer", () => {
    render(<GameCanvas level={makeLevel({ start: { x: 170, y: 50 } })} />);
    tick(2);

    fireEvent.click(screen.getByRole("button", { name: "Jogar novamente" }));

    expect(screen.queryByText("Fase concluída!")).toBeNull();
    expect(screen.getByText("Mortes: 0")).toBeTruthy();
  });

  it("a tecla R zera mortes e volta o jogador ao início", () => {
    render(<GameCanvas level={makeLevel({ enemies: [{ x: 60, y: 50, radius: 10 }] })} />);
    tick();
    const origin = playerPosition();
    press("ArrowRight");
    tick(3);
    expect(screen.getByText("Mortes: 1")).toBeTruthy();

    press("r");
    release("ArrowRight");
    tick();

    expect(screen.getByText("Mortes: 0")).toBeTruthy();
    expect(screen.queryByText(/Você bateu em um inimigo/)).toBeNull();
    expect(playerPosition()).toEqual(origin);
  });

  it("a tecla R devolve a moeda coletada", () => {
    render(<GameCanvas level={makeLevel({ coins: [COIN] })} />);
    tick();
    press("ArrowRight");
    tick(3);
    release("ArrowRight");
    fireEvent.click(screen.getByRole("button", { name: "2" }));
    tick();
    expect(screen.getByText("Moedas: 1/1")).toBeTruthy();

    press("R");

    expect(screen.getByText("Moedas: 0/1")).toBeTruthy();
  });
});

describe("GameCanvas - fase padrão", () => {
  it("sem a propriedade level, carrega a Fase 1", () => {
    render(<GameCanvas />);
    tick();
    expect(screen.getAllByText("Fase 1").length).toBeGreaterThan(0);
  });
});
