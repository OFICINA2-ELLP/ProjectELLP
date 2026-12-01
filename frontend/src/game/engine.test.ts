import { describe, expect, it } from "vitest";
import { answerQuestion, COUNTDOWN_SECONDS, createState, restart, step } from "./engine";
import type { Input, Level } from "./types";

const IDLE: Input = { dx: 0, dy: 0 };
const RIGHT: Input = { dx: 1, dy: 0 };

// Fase mínima: sala aberta 200x100, jogador de 20 px, sem inimigos nem moedas.
function makeLevel(overrides: Partial<Level> = {}): Level {
  return {
    id: "test",
    name: "Teste",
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

describe("RF02 - posição inicial", () => {
  it("createState posiciona o jogador no ponto inicial, sem mortes nem moedas", () => {
    const level = makeLevel({ coins: [{ x: 100, y: 50, radius: 5 }] });
    const state = createState(level);

    expect(state.player).toEqual(level.start);
    expect(state.deaths).toBe(0);
    expect(state.collected).toEqual([false]);
    expect(state.status).toBe("playing");
  });

  it("não compartilha o objeto start com o estado", () => {
    const level = makeLevel();
    const state = createState(level);
    state.player.x = 999;
    expect(level.start.x).toBe(30);
  });
});

describe("RF03 - movimentação", () => {
  it("move o jogador conforme a direção e o tempo", () => {
    const level = makeLevel();
    const state = createState(level);
    step(level, state, RIGHT, 0.1);
    expect(state.player.x).toBeCloseTo(40);
    expect(state.player.y).toBe(50);
  });

  it("normaliza a velocidade na diagonal", () => {
    const level = makeLevel();
    const state = createState(level);
    step(level, state, { dx: 1, dy: 1 }, 0.1);
    const moved = Math.hypot(state.player.x - 30, state.player.y - 50);
    expect(moved).toBeCloseTo(10);
  });

  it("não se move sem entrada", () => {
    const level = makeLevel();
    const state = createState(level);
    step(level, state, IDLE, 1);
    expect(state.player).toEqual(level.start);
  });
});

describe("RF09 - limites e paredes", () => {
  it("impede de sair do mapa", () => {
    const level = makeLevel();
    const state = createState(level);
    step(level, state, { dx: -1, dy: 0 }, 5);
    expect(state.player.x).toBe(30);
    step(level, state, { dx: 0, dy: -1 }, 5);
    expect(state.player.y).toBe(50);
  });

  it("impede de atravessar parede", () => {
    const level = makeLevel({ walls: [{ x: 80, y: 0, w: 10, h: 100 }] });
    const state = createState(level);
    step(level, state, RIGHT, 2);
    expect(state.player.x).toBe(30);
  });

  it("desliza ao longo da parede quando um eixo está livre", () => {
    const level = makeLevel({ walls: [{ x: 50, y: 0, w: 10, h: 100 }] });
    const state = createState(level);
    state.player = { x: 39, y: 60 };
    step(level, state, { dx: 1, dy: -1 }, 0.05);
    expect(state.player.x).toBe(39);
    expect(state.player.y).toBeLessThan(60);
  });
});

describe("RF05 e RF10 - inimigos", () => {
  const enemy = { x: 130, y: 50, radius: 10, vx: -100, minX: 100, maxX: 160 };

  it("move o inimigo e inverte a direção nos limites", () => {
    const level = makeLevel({ enemies: [enemy] });
    const state = createState(level);

    step(level, state, IDLE, 0.2);
    expect(state.enemies[0].x).toBeCloseTo(110);

    step(level, state, IDLE, 0.5);
    expect(state.enemies[0].x).toBe(100);
    expect(state.enemies[0].vx).toBe(100);

    step(level, state, IDLE, 1);
    expect(state.enemies[0].x).toBe(160);
    expect(state.enemies[0].vx).toBe(-100);
  });

  it("não move inimigo sem limites ou sem velocidade", () => {
    const level = makeLevel({ enemies: [{ x: 100, y: 10, radius: 5 }] });
    const state = createState(level);
    step(level, state, IDLE, 1);
    expect(state.enemies[0]).toMatchObject({ x: 100, y: 10 });
  });

  it("move inimigo no eixo vertical", () => {
    const level = makeLevel({
      enemies: [{ x: 100, y: 20, radius: 5, vy: 50, minY: 10, maxY: 90 }],
    });
    const state = createState(level);
    step(level, state, IDLE, 1);
    expect(state.enemies[0].y).toBeCloseTo(70);
  });

  it("ao tocar o inimigo, volta ao início e incrementa as mortes", () => {
    const level = makeLevel({ enemies: [{ x: 50, y: 50, radius: 10 }] });
    const state = createState(level);
    state.player = { x: 45, y: 50 };

    step(level, state, IDLE, 0.016);

    expect(state.player).toEqual(level.start);
    expect(state.deaths).toBe(1);
    expect(state.status).toBe("playing");
  });
});

describe("RF06 e RF07 - moedas e perguntas", () => {
  const coin = { x: 40, y: 50, radius: 8 };

  it("tocar a moeda pausa o jogo e abre a pergunta", () => {
    const level = makeLevel({ coins: [coin] });
    const state = createState(level);

    step(level, state, RIGHT, 0.1);

    expect(state.status).toBe("question");
    expect(state.pendingCoin).toBe(0);
  });

  it("não avança a simulação enquanto a pergunta está aberta", () => {
    const level = makeLevel({ coins: [coin] });
    const state = createState(level);
    step(level, state, RIGHT, 0.1);
    const frozen = { ...state.player };

    step(level, state, RIGHT, 1);

    expect(state.player).toEqual(frozen);
  });

  it("resposta correta coleta a moeda e inicia a contagem de 3 s", () => {
    const level = makeLevel({ coins: [coin] });
    const state = createState(level);
    step(level, state, RIGHT, 0.1);

    answerQuestion(level, state, true);

    expect(state.collected[0]).toBe(true);
    expect(state.status).toBe("countdown");
    expect(state.countdown).toBe(COUNTDOWN_SECONDS);
    expect(state.pendingCoin).toBeNull();
  });

  it("a contagem retoma o jogo ao zerar", () => {
    const level = makeLevel({ coins: [coin] });
    const state = createState(level);
    step(level, state, RIGHT, 0.1);
    answerQuestion(level, state, true);

    step(level, state, IDLE, 2);
    expect(state.status).toBe("countdown");
    expect(state.countdown).toBeCloseTo(1);

    step(level, state, IDLE, 1.5);
    expect(state.status).toBe("playing");
    expect(state.countdown).toBe(0);
  });

  it("resposta incorreta volta ao início e a moeda continua disponível", () => {
    const level = makeLevel({ coins: [coin] });
    const state = createState(level);
    step(level, state, RIGHT, 0.1);

    answerQuestion(level, state, false);

    expect(state.player).toEqual(level.start);
    expect(state.deaths).toBe(1);
    expect(state.collected[0]).toBe(false);
    expect(state.status).toBe("playing");
  });

  it("ignora resposta quando não há pergunta aberta", () => {
    const level = makeLevel({ coins: [coin] });
    const state = createState(level);
    answerQuestion(level, state, false);
    expect(state.deaths).toBe(0);
  });
});

describe("RF11 - chegada", () => {
  it("vence ao chegar na zona final com todas as moedas", () => {
    const level = makeLevel();
    const state = createState(level);
    state.player = { x: 160, y: 50 };

    step(level, state, IDLE, 0.016);

    expect(state.status).toBe("won");
  });

  it("não vence na zona final com moeda pendente", () => {
    const level = makeLevel({ coins: [{ x: 100, y: 20, radius: 5 }] });
    const state = createState(level);
    state.player = { x: 160, y: 50 };

    step(level, state, IDLE, 0.016);

    expect(state.status).toBe("playing");
  });

  it("para a simulação depois de vencer", () => {
    const level = makeLevel();
    const state = createState(level);
    state.status = "won";
    step(level, state, RIGHT, 1);
    expect(state.player).toEqual(level.start);
  });
});

describe("RF12 - reiniciar", () => {
  it("zera moedas, mortes e posição", () => {
    const level = makeLevel({ coins: [{ x: 40, y: 50, radius: 8 }] });
    const state = createState(level);
    state.collected[0] = true;
    state.deaths = 4;
    state.player = { x: 120, y: 20 };
    state.status = "won";

    restart(level, state);

    expect(state).toEqual(createState(level));
  });
});
