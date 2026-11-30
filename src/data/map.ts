import type { Vec } from '../game/path';

export const TILE = 32;
export const COLS = 24;
export const ROWS = 16;
export const MAP_W = COLS * TILE;
export const MAP_H = ROWS * TILE;

/** Path corners in tile coordinates; first and last are off-screen. */
const CORNERS: [number, number][] = [
  [-1, 3], [5, 3], [5, 10], [11, 10], [11, 4], [17, 4], [17, 12], [21, 12], [21, 7], [24, 7],
];

const POND: [number, number][] = [
  [1, 12], [2, 12], [3, 12], [1, 13], [2, 13], [3, 13], [4, 13], [2, 14], [3, 14],
];
const TREES: [number, number][] = [
  [8, 6], [14, 8], [1, 1], [9, 14], [22, 2], [19, 9], [13, 14], [7, 1], [15, 1],
];
const ROCKS: [number, number][] = [[20, 2], [2, 7], [8, 8], [23, 14]];

function buildTiles(): string[] {
  const grid: string[][] = Array.from({ length: ROWS }, () => Array(COLS).fill('.'));
  for (let i = 1; i < CORNERS.length; i++) {
    const [ax, ay] = CORNERS[i - 1], [bx, by] = CORNERS[i];
    const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
    for (let s = 0; s <= steps; s++) {
      const x = ax + Math.sign(bx - ax) * s, y = ay + Math.sign(by - ay) * s;
      if (x >= 0 && x < COLS && y >= 0 && y < ROWS) grid[y][x] = '#';
    }
  }
  for (const [x, y] of POND) grid[y][x] = '~';
  for (const [x, y] of TREES) if (grid[y][x] === '.') grid[y][x] = 'T';
  for (const [x, y] of ROCKS) if (grid[y][x] === '.') grid[y][x] = 'R';
  return grid.map((r) => r.join(''));
}

export const MAP = {
  cols: COLS,
  rows: ROWS,
  tiles: buildTiles(),
  waypoints: CORNERS.map(([x, y]): Vec => ({ x: x * TILE + TILE / 2, y: y * TILE + TILE / 2 })),
};

export function tileAt(x: number, y: number): string {
  const c = Math.floor(x / TILE), r = Math.floor(y / TILE);
  if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return 'X';
  return MAP.tiles[r][c];
}

export function isBuildable(x: number, y: number): boolean {
  return tileAt(x, y) === '.';
}
