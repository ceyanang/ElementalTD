import { describe, it, expect } from 'vitest';
import { Path } from '../src/game/path';
import { MAP, TILE, COLS, ROWS } from '../src/data/map';

describe('Path', () => {
  const p = new Path([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }]);
  it('measures length', () => expect(p.length).toBe(20));
  it('pointAt ends', () => {
    expect(p.pointAt(0)).toEqual({ x: 0, y: 0 });
    expect(p.pointAt(20)).toEqual({ x: 10, y: 10 });
  });
  it('pointAt mid second segment', () => expect(p.pointAt(15)).toEqual({ x: 10, y: 5 }));
  it('distanceToPath', () => expect(p.distanceToPath({ x: 5, y: 3 })).toBe(3));
  it('map waypoints sit on path tiles or off-screen', () => {
    for (const w of MAP.waypoints) {
      const c = Math.floor(w.x / TILE), r = Math.floor(w.y / TILE);
      if (c < 0 || c >= COLS || r < 0 || r >= ROWS) continue;
      expect(MAP.tiles[r][c]).toBe('#');
    }
  });
});
