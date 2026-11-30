import type { Input } from "./types";

/** Teclas que movem o jogador. Teclado e direcional de toque usam esta mesma tabela. */
export const KEY_DIRECTIONS: Record<string, { dx?: -1 | 1; dy?: -1 | 1 }> = {
  ArrowUp: { dy: -1 },
  ArrowDown: { dy: 1 },
  ArrowLeft: { dx: -1 },
  ArrowRight: { dx: 1 },
  w: { dy: -1 },
  s: { dy: 1 },
  a: { dx: -1 },
  d: { dx: 1 },
};

export type TouchDirection = "up" | "down" | "left" | "right";

/** Cada botão do direcional vale como a seta correspondente do teclado. */
export const TOUCH_KEYS: Record<TouchDirection, string> = {
  up: "ArrowUp",
  down: "ArrowDown",
  left: "ArrowLeft",
  right: "ArrowRight",
};

/** Junta as teclas pressionadas (de qualquer origem) em um único movimento. */
export function readInput(...sources: Iterable<string>[]): Input {
  let dx = 0;
  let dy = 0;

  for (const source of sources) {
    for (const key of source) {
      const direction = KEY_DIRECTIONS[key];
      dx += direction?.dx ?? 0;
      dy += direction?.dy ?? 0;
    }
  }

  return { dx: Math.sign(dx) as Input["dx"], dy: Math.sign(dy) as Input["dy"] };
}
