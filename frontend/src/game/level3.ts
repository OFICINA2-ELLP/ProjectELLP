import type { Level } from "./types";

export const level3: Level = {
  id: "level-3",
  name: "Fase 3",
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
    { x: 220, y: 80, w: 32, h: 210 },
    { x: 375, y: 190, w: 32, h: 210 },
    { x: 530, y: 80, w: 32, h: 210 },
  ],

  coins: [
    { x: 165, y: 130, radius: 9 },
    { x: 300, y: 220, radius: 9 },
    { x: 620, y: 130, radius: 9 },
  ],

  enemies: [
    { x: 155, y: 200, radius: 12, vx: 205, minX: 140, maxX: 195 },
    { x: 178, y: 340, radius: 12, vx: -210, minX: 140, maxX: 200 },
    { x: 285, y: 310, radius: 12, vy: -210, minY: 105, maxY: 375 },
    { x: 340, y: 155, radius: 12, vy: 195, minY: 105, maxY: 375 },
    { x: 445, y: 150, radius: 12, vy: 215, minY: 105, maxY: 375 },
    { x: 493, y: 337, radius: 12, vy: -200, minY: 105, maxY: 375 },
    { x: 590, y: 330, radius: 12, vx: 220, minX: 580, maxX: 655 },
    { x: 645, y: 218, radius: 12, vy: 205, minY: 105, maxY: 375 },
  ],
};
