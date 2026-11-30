import { describe, expect, it } from "vitest";
import { KEY_DIRECTIONS, TOUCH_KEYS, readInput } from "./input";

describe("readInput", () => {
  it("sem teclas, não se move", () => {
    expect(readInput(new Set())).toEqual({ dx: 0, dy: 0 });
  });

  it.each([
    ["ArrowUp", { dx: 0, dy: -1 }],
    ["ArrowDown", { dx: 0, dy: 1 }],
    ["ArrowLeft", { dx: -1, dy: 0 }],
    ["ArrowRight", { dx: 1, dy: 0 }],
    ["w", { dx: 0, dy: -1 }],
    ["a", { dx: -1, dy: 0 }],
  ])("%s move para %j", (key, expected) => {
    expect(readInput(new Set([key]))).toEqual(expected);
  });

  it("direções opostas se anulam", () => {
    expect(readInput(new Set(["ArrowLeft", "ArrowRight"]))).toEqual({ dx: 0, dy: 0 });
  });

  it("duas teclas em eixos diferentes andam na diagonal", () => {
    expect(readInput(new Set(["ArrowRight", "ArrowUp"]))).toEqual({ dx: 1, dy: -1 });
  });

  it("a mesma direção por duas origens não passa de 1", () => {
    expect(readInput(new Set(["ArrowRight"]), new Set(["d"]))).toEqual({ dx: 1, dy: 0 });
  });

  it("teclas desconhecidas são ignoradas", () => {
    expect(readInput(new Set(["x", "Enter"]))).toEqual({ dx: 0, dy: 0 });
  });

  it("combina teclado e toque", () => {
    expect(readInput(new Set(["ArrowRight"]), new Set([TOUCH_KEYS.down]))).toEqual({
      dx: 1,
      dy: 1,
    });
  });
});

describe("TOUCH_KEYS", () => {
  it("cada botão de toque equivale a uma seta do teclado", () => {
    expect(Object.values(TOUCH_KEYS).every((key) => key in KEY_DIRECTIONS)).toBe(true);
    expect(readInput([TOUCH_KEYS.up])).toEqual({ dx: 0, dy: -1 });
    expect(readInput([TOUCH_KEYS.left])).toEqual({ dx: -1, dy: 0 });
  });
});
