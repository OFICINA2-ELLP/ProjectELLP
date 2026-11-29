import type { CoinDef, Level, Point, Rect } from "./types";

const TILE = 20;

// # parede, . piso livre, S início, o moeda.
export const LEVEL_2_MAP = `
########################################
########################################
########################################
########################################
............##..........................
............##..........................
.........o..##..........................
............##..........................
............##..........................
............##..........................
............##..........................
............##...........##.............
...S........##...........##.............
.........................##.............
.........................##.............
.........................##.............
.........................##...o.........
.........................##.............
.........................##.............
.........................##.............
########################################
########################################
########################################
########################################
`.trim().split("\n");

const walls: Rect[] = [];
const coins: CoinDef[] = [];
let start: Point | undefined;

LEVEL_2_MAP.forEach((row, y) => {
  for (const wall of row.matchAll(/#+/g)) {
    walls.push({ x: wall.index * TILE, y: y * TILE, w: wall[0].length * TILE, h: TILE });
  }

  for (const marker of row.matchAll(/[So]/g)) {
    const center = { x: (marker.index + 0.5) * TILE, y: (y + 0.5) * TILE };
    if (marker[0] === "S") start = center;
    else coins.push({ ...center, radius: 9 });
  }
});

if (!start) throw new Error("O mapa da Fase 2 está sem ponto inicial.");

export const level2: Level = {
  id: "level-2",
  name: "Fase 2",
  width: LEVEL_2_MAP[0].length * TILE,
  height: LEVEL_2_MAP.length * TILE,
  playerSize: 20,
  playerSpeed: 170,
  start,
  startZone: { x: 0, y: 80, w: 120, h: 320 },
  goalZone: { x: 680, y: 80, w: 120, h: 320 },
  walls,
  coins,

  enemies: [
    { x: 168, y: 185, radius: 12, vx: 180, minX: 145, maxX: 225 },
    { x: 335, y: 125, radius: 12, vy: 180, minY: 100, maxY: 380 },
    { x: 400, y: 330, radius: 12, vy: -190, minY: 100, maxY: 380 },
    { x: 462, y: 176, radius: 12, vy: 175, minY: 100, maxY: 380 },
    { x: 580, y: 286, radius: 12, vx: 195, minX: 565, maxX: 655 },
    { x: 630, y: 130, radius: 12, vy: 180, minY: 100, maxY: 380 },
    { x: 605, y: 370, radius: 12, vx: -185, minX: 565, maxX: 655 },
  ],
};
