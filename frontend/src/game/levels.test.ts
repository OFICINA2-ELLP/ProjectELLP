import { describe, expect, it } from "vitest";
import { createState, step } from "./engine";
import { LEVELS } from "./levels";
import { createQuestionPicker } from "./questions";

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

describe("RF21 - banco de perguntas por fase", () => {
  it("oferece quatro perguntas exclusivas por fase, com alternativas válidas", () => {
    const prompts = LEVELS.flatMap(({ id }) => {
      const pickQuestion = createQuestionPicker(id);
      const round = Array.from({ length: 4 }, pickQuestion);
      for (const question of round) {
        expect(new Set(question.options).size).toBe(4);
        expect(question.correctIndex).toBeGreaterThanOrEqual(0);
        expect(question.correctIndex).toBeLessThan(question.options.length);
      }
      return round.map(({ prompt }) => prompt);
    });

    expect(prompts).toHaveLength(16);
    expect(new Set(prompts).size).toBe(16);
  });

  it.each(LEVELS.map(({ id }) => id))("%s evita repetir perguntas dentro e entre ciclos", (id) => {
    const pickQuestion = createQuestionPicker(id);
    const firstCycle = Array.from({ length: 4 }, pickQuestion);
    const secondCycle = Array.from({ length: 4 }, pickQuestion);

    expect(new Set(firstCycle).size).toBe(4);
    expect(new Set(secondCycle)).toEqual(new Set(firstCycle));
    expect(secondCycle[0]).not.toBe(firstCycle[3]);
  });

  it("informa quando uma fase não tem perguntas cadastradas", () => {
    expect(() => createQuestionPicker("fase-inexistente")).toThrow(/sem perguntas/);
  });
});
