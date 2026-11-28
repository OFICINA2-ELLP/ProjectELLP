import type { Level } from "./types";

export const level2: Level = {
  name: "Fase 2",
  width: 800,
  height: 480,
  playerSize: 20,
  playerSpeed: 170,

  start: { x: 60, y: 240 },
  startZone: { x: 0, y: 80, w: 120, h: 320 },
  goalZone: { x: 680, y: 80, w: 120, h: 320 },

  walls: [
    { x: 0, y: 0, w: 800, h: 80 },
    { x: 0, y: 400, w: 800, h: 80 },
    { x: 250, y: 80, w: 32, h: 170 },
    { x: 510, y: 230, w: 32, h: 170 },
  ],

  coins: [
    { x: 190, y: 135, radius: 9 },
    { x: 607, y: 335, radius: 9 },
  ],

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
