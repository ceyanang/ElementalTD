import { describe, it, expect } from 'vitest';
import { Economy, layerPay, sellValue } from '../src/game/economy';

describe('Economy', () => {
  it('spends and affords', () => {
    const e = new Economy(300);
    expect(e.spend(200)).toBe(200);
    expect(e.money).toBe(100);
    expect(e.canAfford(200)).toBe(false);
  });
  it('trims code input and goes free', () => {
    const e = new Economy(100);
    expect(e.enterCode(' 999 ')).toBe(true);
    expect(e.canAfford(1e9)).toBe(true);
    expect(e.spend(500)).toBe(0);
    expect(e.money).toBe(100);
    e.earn(5);
    expect(e.money).toBe(105);
    e.enterCode('999');
    expect(e.admin).toBe(false);
  });
  it('ignores other codes', () => expect(new Economy().enterCode('123')).toBe(false));
  it('sell value', () => expect(sellValue(1000)).toBe(700));
});

describe('layerPay', () => {
  it('steps up every 15 rounds', () => {
    expect([1, 14, 15, 29, 30, 45, 80].map(layerPay)).toEqual([1, 1, 2, 2, 3, 4, 6]);
  });
});
