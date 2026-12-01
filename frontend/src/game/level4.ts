import type { Level } from "./types";

export const level4: Level = {
  id: "level-4",
  name: "Fase 4",
  width: 800,
  height: 480,
  playerSize: 20,
  playerSpeed: 170,

  start: { x: 60, y: 240 },
  startZone: { x: 0, y: 80, w: 120, h: 320 },
  goalZone: { x: 700, y: 80, w: 100, h: 320 },

  walls: [
    { x: 0, y: 0, w: 800, h: 80 },
    { x: 0, y: 400, w: 800, h: 80 },
    { x: 200, y: 80, w: 30, h: 235 },
    { x: 330, y: 165, w: 30, h: 235 },
    { x: 460, y: 80, w: 30, h: 235 },
    { x: 590, y: 165, w: 30, h: 235 },
  ],

  coins: [
    { x: 155, y: 135, radius: 9 },
    { x: 275, y: 290, radius: 9 },
    { x: 408, y: 142, radius: 9 },
    { x: 540, y: 345, radius: 9 },
  ],

  enemies: [
    { x: 150, y: 220, radius: 13, vx: 220, minX: 135, maxX: 180 },
    { x: 160, y: 350, radius: 13, vx: -225, minX: 130, maxX: 185 },
    { x: 255, y: 180, radius: 15, vy: 220, minY: 100, maxY: 380 },
    { x: 305, y: 340, radius: 14, vy: -225, minY: 100, maxY: 380 },
    { x: 390, y: 350, radius: 12, vy: -230, minY: 100, maxY: 380 },
    { x: 435, y: 190, radius: 12, vy: 225, minY: 100, maxY: 380 },
    { x: 515, y: 230, radius: 14, vy: 235, minY: 100, maxY: 380 },
    { x: 565, y: 345, radius: 14, vy: -230, minY: 100, maxY: 380 },
    { x: 655, y: 120, radius: 12, vx: 235, minX: 635, maxX: 680 },
    { x: 665, y: 320, radius: 17, vy: -235, minY: 100, maxY: 380 },
  ],
};
