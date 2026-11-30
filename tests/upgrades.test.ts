import { describe, it, expect } from 'vitest';
import { canBuy, computeStats } from '../src/game/upgrades';
import { WARRIORS, WARRIOR_KINDS } from '../src/data/warriors';

describe('canBuy', () => {
  it('fresh ok', () => expect(canBuy([0, 0, 0], 0).ok).toBe(true));
  it('third path locked', () => expect(canBuy([2, 2, 0], 2).reason).toBe('locked'));
  it('second path capped at 2', () => expect(canBuy([3, 2, 0], 1).reason).toBe('capped'));
  it('can take one path to 3', () => expect(canBuy([2, 2, 0], 0).ok).toBe(true));
  it('maxed', () => expect(canBuy([5, 0, 0], 0).reason).toBe('maxed'));
  it('can go 5/2', () => expect(canBuy([4, 2, 0], 0).ok).toBe(true));
});

describe('computeStats', () => {
  it('water torrent pop 4', () => expect(computeStats('water', [2, 0, 0]).pop).toBe(4));
  it('nature overgrowth interval', () =>
    expect(computeStats('nature', [0, 5, 0]).interval).toBeCloseTo(0.9 / 1.35 / 3));
  it('nature barbed pierce', () => expect(computeStats('nature', [2, 0, 0]).pierce).toBe(5));
  it('damage types', () => {
    expect(computeStats('air', [0, 0, 0]).pop).toBe(0);
    const t = (k: 'nature' | 'earth' | 'water' | 'air', tiers: [number, number, number]) => {
      const s = computeStats(k, tiers);
      return [s.sharp, s.blunt, s.magic];
    };
    expect(t('nature', [0, 0, 0])).toEqual([true, false, false]);
    expect(t('nature', [0, 0, 3])).toEqual([true, true, false]); // Rootstrike adds blunt
    for (const k of ['earth', 'water', 'air'] as const) expect(t(k, [0, 0, 0])).toEqual([false, true, false]);
  });
  it('camo detection comes from cheap second-path upgrades', () => {
    expect(computeStats('nature', [0, 0, 0]).detect).toBe(false);
    expect(computeStats('nature', [0, 0, 2]).detect).toBe(true);
    expect(computeStats('earth', [0, 0, 2]).detect).toBe(true);
    expect(computeStats('water', [0, 2, 0]).detect).toBe(false);
    expect(computeStats('water', [0, 0, 2]).detect).toBe(true);
    expect(computeStats('air', [0, 0, 2]).buffDetect).toBe(true);
  });
  it('every warrior has full trees', () => {
    for (const k of WARRIOR_KINDS) {
      expect(WARRIORS[k].paths).toHaveLength(3);
      for (const p of WARRIORS[k].paths) {
        expect(p.tiers).toHaveLength(5);
        for (const t of p.tiers) expect(t.cost).toBeGreaterThan(0);
      }
    }
  });
});
