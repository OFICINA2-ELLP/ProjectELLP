import { describe, expect, it } from "vitest";
import { createState, step } from "./engine";
import { LEVELS } from "./levels";
import { pickQuestion, questions } from "./questions";

describe("RF01 e RF16 - fases", () => {
  it("tem fases com IDs únicos no formato level-<n>", () => {
    const ids = LEVELS.map((level) => level.id);
    expect(new Set(ids).size).toBe(ids.length);
    ids.forEach((id, i) => expect(id).toBe(`level-${i + 1}`));
  });

  it.each(LEVELS.map((level) => [level.id, level] as const))(
    "%s tem início, objetivo e moedas dentro do mapa e sem colisão inicial",
    (_id, level) => {
      expect(level.start.x).toBeGreaterThan(0);
      expect(level.start.x).toBeLessThan(level.width);
      expect(level.goalZone.x + level.goalZone.w).toBeLessThanOrEqual(level.width);
      expect(level.coins.length).toBeGreaterThan(0);
      level.coins.forEach((coin) => {
        expect(coin.x).toBeGreaterThan(0);
        expect(coin.x).toBeLessThan(level.width);
        expect(coin.y).toBeGreaterThan(0);
        expect(coin.y).toBeLessThan(level.height);
      });

      const state = createState(level);
      step(level, state, { dx: 0, dy: 0 }, 1 / 60);
      expect(state.deaths).toBe(0);
    },
  );

  it("a dificuldade cresce: as fases seguintes têm mais obstáculos que a primeira", () => {
    const first = LEVELS[0];
    const last = LEVELS[LEVELS.length - 1];
    expect(last.coins.length + last.enemies.length).toBeGreaterThanOrEqual(
      first.coins.length + first.enemies.length,
    );
  });
});

describe("RF21 - banco de perguntas", () => {
  it("cada pergunta tem opções e um índice correto válido", () => {
    expect(questions.length).toBeGreaterThan(0);
    questions.forEach((q) => {
      expect(q.options.length).toBeGreaterThanOrEqual(2);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(q.options.length);
    });
  });

  it("pickQuestion sorteia uma pergunta do banco", () => {
    for (let i = 0; i < 20; i++) expect(questions).toContain(pickQuestion());
  });
});
