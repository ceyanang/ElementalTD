import { describe, it, expect } from 'vitest';
import { GameState } from '../src/game/state';
import { WARRIORS } from '../src/data/warriors';
import { sellValue } from '../src/game/economy';
import { ROUNDS } from '../src/data/rounds';

const run = (g: GameState, seconds: number) => { for (let i = 0; i < Math.round(seconds * 60); i++) g.tick(); };
// First path row is y=112 (tile row 3) from x=-16 to x=176.
const NEAR_START = { x: 80, y: 152 };

describe('GameState', () => {
  it('round 1 spawns 20 greens and pays $101 at the end', () => {
    const g = new GameState();
    g.economy.enterCode('999'); // so placement is free
    g.place('nature', NEAR_START);
    g.place('earth', { x: 140, y: 72 });
    g.economy.enterCode('999');
    const before = g.economy.money;
    expect(g.startRound()).toBe(true);
    let spawned = 0, seen = new Set<number>();
    for (let i = 0; i < 60 * 60 && g.phase === 'wave'; i++) {
      g.tick();
      for (const s of g.slimes) if (!seen.has(s.id)) { seen.add(s.id); spawned++; }
    }
    expect(spawned).toBe(20);
    expect(g.phase).toBe('build');
    expect(g.economy.money - before).toBe(101 + (20 - (100 - g.lives)));
  });

  it('leaks cost total layers', () => {
    const g = new GameState();
    g.spawnSlime('green', g.path.length - 1);
    g.spawnSlime('red', g.path.length - 1);
    g.tick();
    expect(g.lives).toBe(100 - 1 - 7);
  });

  it('nature pops greens for $1 each', () => {
    const g = new GameState();
    g.place('nature', NEAR_START);
    const m = g.economy.money;
    g.spawnSlime('green', 60);
    run(g, 2);
    expect(g.slimes).toHaveLength(0);
    expect(g.economy.money).toBe(m + 1);
  });

  it('sharp thorns bounce off stone, blunt earth breaks it', () => {
    const g = new GameState();
    g.place('nature', NEAR_START);
    const s = g.spawnSlime('stone', 60);
    run(g, 1.5);
    expect(g.slimes.map((x) => x.kind)).toEqual(['stone']);
    expect(s.id).toBe(g.slimes[0].id);

    const h = new GameState();
    h.economy.enterCode('999');
    h.place('earth', NEAR_START);
    h.spawnSlime('stone', 80);
    run(h, 1.5);
    expect(h.slimes.some((x) => x.kind === 'stone')).toBe(false);
  });

  it('air pushes back 40px', () => {
    const g = new GameState();
    g.place('air', NEAR_START);
    const s = g.spawnSlime('green', 100);
    g.tick();
    expect(s.dist).toBeCloseTo(100 + 1 - 40, 0);
  });

  it('water pops a blue in one hit', () => {
    const g = new GameState();
    g.place('water', NEAR_START);
    g.spawnSlime('blue', 70);
    run(g, 1);
    expect(g.slimes).toHaveLength(0);
    expect(g.economy.money).toBe(650 - 400 + 2);
  });

  it('upgrade charges and recomputes, fails when not allowed', () => {
    const g = new GameState();
    const w = g.place('nature', NEAR_START)!;
    expect(g.upgrade(w.id, 0)).toBe(true);
    expect(g.economy.money).toBe(650 - 200 - 120);
    expect(w.stats.pierce).toBe(3);
    expect(w.spent).toBe(320);
    g.upgrade(w.id, 1);
    expect(g.upgrade(w.id, 2)).toBe(false); // locked
    g.economy.money = 100;
    expect(g.upgrade(w.id, 0)).toBe(false); // can't afford $180
  });

  it('double speed equals two ticks (deterministic)', () => {
    const make = () => {
      const g = new GameState();
      g.place('nature', NEAR_START);
      g.startRound();
      return g;
    };
    const a = make(), b = make();
    run(a, 10);
    for (let i = 0; i < 300; i++) { b.tick(); b.tick(); }
    expect(b.slimes.map((s) => [s.kind, s.dist])).toEqual(a.slimes.map((s) => [s.kind, s.dist]));
    expect(b.economy.money).toBe(a.economy.money);
  });

  it('sell removes warrior and its buffs', () => {
    const g = new GameState();
    g.economy.enterCode('999');
    const n = g.place('nature', NEAR_START)!;
    const a = g.place('air', { x: 80, y: 200 })!;
    g.economy.enterCode('999');
    g.economy.money = 1000;
    g.upgrade(a.id, 2);
    g.tick();
    expect(n.eff.interval).toBeLessThan(n.stats.interval);
    const spent = a.spent, m = g.economy.money;
    g.sell(a.id);
    expect(g.warrior(a.id)).toBeUndefined();
    expect(n.eff.interval).toBe(n.stats.interval);
    expect(g.economy.money).toBe(m + sellValue(spent));
  });

  it('admin purchases sell for $0', () => {
    const g = new GameState();
    g.economy.enterCode('999');
    const w = g.place('water', NEAR_START)!;
    g.economy.enterCode('999');
    g.sell(w.id);
    expect(g.economy.money).toBe(650);
  });

  it('rejects invalid placement', () => {
    const g = new GameState();
    expect(g.canPlace('nature', { x: 80, y: 112 })).toBe(false); // on path
    expect(g.canPlace('nature', { x: 64, y: 400 })).toBe(false); // pond
    g.place('nature', NEAR_START);
    expect(g.canPlace('nature', { x: NEAR_START.x + 10, y: NEAR_START.y })).toBe(false); // overlap
    g.economy.money = 10;
    expect(g.canPlace('water', { x: 300, y: 200 })).toBe(false); // broke
    g.startRound();
    g.economy.money = 1000;
    expect(g.canPlace('nature', { x: 300, y: 200 })).toBe(true); // mid-round ok
  });

  it('wins after the last round, loses at 0 lives', () => {
    const g = new GameState();
    g.round = ROUNDS.length - 1;
    g.startRound();
    g['queue'] = [];
    g.tick();
    expect(g.phase).toBe('won');

    const h = new GameState();
    h.lives = 3;
    h.spawnSlime('red', h.path.length - 1);
    h.tick();
    expect(h.phase).toBe('lost');
    expect(h.lives).toBe(0);
  });

  it('every warrior cost matches spec', () => {
    expect([WARRIORS.nature.cost, WARRIORS.earth.cost, WARRIORS.air.cost, WARRIORS.water.cost]).toEqual([200, 300, 250, 400]);
  });
});
