import { describe, it, expect } from 'vitest';
import { computeLayout, toLogical } from '../src/ui/layout';

describe('layout', () => {
  it('desktop 1080p scales x2', () => {
    const l = computeLayout(1920, 1080, 1, false);
    expect(l).toMatchObject({ scale: 2, rotated: false, phone: false, width: 960 });
  });
  it('portrait iPhone rotates, phone layout, crisp 2/3 scale', () => {
    const l = computeLayout(390, 844, 3, true);
    expect(l.rotated).toBe(true);
    expect(l.phone).toBe(true);
    expect(l.scale).toBeCloseTo(2 / 3);
  });
  it('falls back to fill when integer scale wastes too much', () => {
    const l = computeLayout(844, 390, 2, true);
    expect(l.rotated).toBe(false);
    expect(l.scale).toBeCloseTo(390 / 540);
  });
});

describe('toLogical', () => {
  it('unrotated corners', () => {
    const r = { left: 10, top: 20, width: 768, height: 512 };
    expect(toLogical(10, 20, r, false)).toEqual({ x: 0, y: 0 });
    expect(toLogical(778, 532, r, false)).toEqual({ x: 768, y: 512 });
  });
  it('maps rotated pointer to map coords', () => {
    // rotated box on screen is 512 wide, 768 tall
    const r = { left: 0, top: 0, width: 512, height: 768 };
    expect(toLogical(512, 0, r, true)).toEqual({ x: 0, y: 0 });
    expect(toLogical(0, 768, r, true)).toEqual({ x: 768, y: 512 });
    expect(toLogical(512, 384, r, true)).toEqual({ x: 384, y: 0 });
  });
});
