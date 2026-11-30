import { describe, it, expect } from 'vitest';
import { GameState, typesOf } from '../src/game/state';
import { SLIMES, MAX_PUSH_TOTAL, isBoss, type SlimeKind } from '../src/data/slimes';
import { leakCost, regrowStep, totalLayers, isBlocked } from '../src/game/slime';
import { pickTargets } from '../src/game/targeting';

const run = (g: GameState, seconds: number) => { for (let i = 0; i < Math.round(seconds * 60); i++) g.tick(); };
const NEAR_START = { x: 80, y: 152 };
const BLUNT = ['blunt' as const], SHARP = ['sharp' as const];

describe('damage types', () => {
  it('stone shrugs off sharp, iron shrugs off blunt, neither blocks magic', () => {
    expect(isBlocked('stone', SHARP)).toBe(true);
    expect(isBlocked('stone', BLUNT)).toBe(false);
    expect(isBlocked('iron', BLUNT)).toBe(true);
    expect(isBlocked('iron', SHARP)).toBe(false);
    expect(isBlocked('stone', ['magic'])).toBe(false);
    expect(isBlocked('iron', ['magic'])).toBe(false);
  });
  it('an attack carrying both types gets through either shell', () => {
    expect(isBlocked('stone', ['sharp', 'blunt'])).toBe(false);
    expect(isBlocked('iron', ['sharp', 'blunt'])).toBe(false);
  });
  it('typesOf lists the flags that are set', () => {
    expect(typesOf({ sharp: true, blunt: false, magic: false })).toEqual(['sharp']);
    expect(typesOf({ sharp: true, blunt: true, magic: false })).toEqual(['sharp', 'blunt']);
  });
  it('nature (sharp) pops iron but not stone; water (blunt) pops stone but not iron', () => {
    const n = new GameState();
    n.place('nature', NEAR_START);
    n.spawnSlime('iron', 60); n.spawnSlime('stone', 62);
    run(n, 1.5);
    expect(n.slimes.some((s) => s.kind === 'stone')).toBe(true);
    expect(n.slimes.some((s) => s.kind === 'iron')).toBe(false);

    const w = new GameState();
    w.place('water', NEAR_START);
    w.spawnSlime('iron', 60); w.spawnSlime('stone', 62);
    run(w, 3);
    expect(w.slimes.some((s) => s.kind === 'iron')).toBe(true);
    expect(w.slimes.some((s) => s.kind === 'stone')).toBe(false);
  });
});

describe('roster', () => {
  it('every kind exists and children are known', () => {
    for (const [k, d] of Object.entries(SLIMES)) {
      expect(d.speed, k).toBeGreaterThan(0);
      for (const c of d.children) expect(SLIMES[c], `${k} -> ${c}`).toBeDefined();
    }
  });
  it('boss tree is MOAB-like: golem -> 4 crystal, titan -> 4 golem, colossus -> 4 titan', () => {
    expect(SLIMES.golem.children).toEqual(Array(4).fill('crystal'));
    expect(SLIMES.titan.children).toEqual(Array(4).fill('golem'));
    expect(SLIMES.colossus.children).toEqual(Array(4).fill('titan'));
    expect(['golem', 'titan', 'colossus'].every((k) => isBoss(k as SlimeKind))).toBe(true);
    expect(isBoss('crystal')).toBe(false);
  });
  it('layers and leak costs', () => {
    expect(totalLayers('yellow')).toBe(5);
    expect(totalLayers('crystal')).toBe(1 + 2 * 7);
    expect(leakCost('crystal')).toBe(15);
    expect(leakCost('golem')).toBe(25);
    expect(leakCost('colossus')).toBe(100);
  });
});

describe('boss HP', () => {
  it('a golem takes hit-by-hit damage and splits into 4 crystals only at 0 HP', () => {
    const g = new GameState();
    const b = g.spawnSlime('golem', 100);
    expect(b.hp).toBe(200);
    expect(g.damage(b, 5, BLUNT)).toBeNull();
    expect(b.hp).toBe(195);
    const kids = g.damage(b, 500, BLUNT)!;
    expect(kids.map((k) => k.kind)).toEqual(Array(4).fill('crystal'));
    expect(g.slimes).toHaveLength(4);
  });
  it('fortified bosses have double HP but their children are not fortified', () => {
    const g = new GameState();
    const b = g.spawnSlime('golem', 100, { fort: true });
    expect(b.hp).toBe(400);
    const kids = g.damage(b, 1000, BLUNT)!;
    expect(kids.every((k) => !k.fort)).toBe(true);
  });
  it('bosses pay per HP dealt, not per layer', () => {
    const g = new GameState();
    const b = g.spawnSlime('golem', 100);
    const m = g.economy.money;
    g.damage(b, 40, BLUNT);
    expect(g.economy.money - m).toBe(10);
  });
  it('bosses ignore freeze and stun, and are pushed only a little', () => {
    const g = new GameState();
    g.economy.enterCode('999');
    const w = g.place('water', NEAR_START)!;
    g.economy.enterCode('999');
    for (let i = 0; i < 3; i++) g.upgrade(w.id, 2); // Frost Shot
    const b = g.spawnSlime('golem', 70);
    run(g, 2);
    expect(b.frozenT).toBe(0);
    expect(b.hp).toBeLessThan(200);
  });
});

describe('camo', () => {
  it('camo slimes are only targeted by warriors that detect them', () => {
    const o = { x: 0, y: 0 };
    const s = [{ kind: 'green' as const, dist: 1, pos: { x: 10, y: 0 }, camo: true }];
    expect(pickTargets('first', o, 100, s)).toHaveLength(0);
    expect(pickTargets('first', o, 100, s, 1, true)).toHaveLength(1);
  });
  it('a fresh nature cannot hit a camo slime, but Keen Eye can', () => {
    const blind = new GameState();
    blind.place('nature', NEAR_START);
    blind.spawnSlime('green', 60, { camo: true });
    run(blind, 2);
    expect(blind.slimes).toHaveLength(1);

    const g = new GameState();
    g.economy.money = 5000;
    const w = g.place('nature', NEAR_START)!;
    g.upgrade(w.id, 2); g.upgrade(w.id, 2); // Long Reach, Keen Eye
    expect(w.stats.detect).toBe(true);
    g.spawnSlime('green', 60, { camo: true });
    run(g, 2);
    expect(g.slimes).toHaveLength(0);
  });
  it('an Air buff lets nearby warriors see camo', () => {
    const g = new GameState();
    g.economy.money = 5000;
    const n = g.place('nature', NEAR_START)!;
    const a = g.place('air', { x: 80, y: 200 })!;
    g.upgrade(a.id, 2); g.upgrade(a.id, 2);
    g.tick();
    expect(n.eff.detect).toBe(true);
    g.spawnSlime('green', 60, { camo: true });
    run(g, 2);
    expect(g.slimes).toHaveLength(0);
  });
  it('children keep the camo trait', () => {
    const g = new GameState();
    const r = g.spawnSlime('red', 100, { camo: true });
    const kids = g.damage(r, 1, SHARP)!;
    expect(kids.every((k) => k.camo)).toBe(true);
  });
});

describe('regrow', () => {
  it('regrowStep walks back up a single-child chain and stops at splits', () => {
    expect(regrowStep('orange', 'green')).toBe('blue');
    expect(regrowStep('orange', 'blue')).toBe('purple');
    expect(regrowStep('orange', 'purple')).toBe('orange');
    expect(regrowStep('orange', 'orange')).toBeNull();
    expect(regrowStep('red', 'purple')).toBeNull(); // red splits in two, so purple cannot grow back into it
  });
  it('a damaged regrow slime climbs back to its old kind but no higher', () => {
    const g = new GameState();
    const o = g.spawnSlime('orange', 10, { regrow: true });
    const [p] = g.damage(o, 2, SHARP)!; // orange -> purple -> blue
    expect(p.kind).toBe('blue');
    expect(p.cap).toBe('orange');
    p.slowPct = 1; p.slowT = 99; // hold it still so we only test regrowth
    run(g, 3.1);
    expect(p.kind).toBe('purple');
    run(g, 3.1);
    expect(p.kind).toBe('orange');
    run(g, 10);
    expect(p.kind).toBe('orange');
  });
  it('a split gives each child its own ceiling', () => {
    const g = new GameState();
    const r = g.spawnSlime('red', 10, { regrow: true });
    const kids = g.damage(r, 1, SHARP)!;
    expect(kids.map((k) => [k.kind, k.cap])).toEqual([['purple', 'purple'], ['purple', 'purple']]);
  });
  it('slimes without regrow never heal', () => {
    const g = new GameState();
    const o = g.spawnSlime('orange', 10);
    const [p] = g.damage(o, 1, SHARP)!;
    p.slowPct = 1; p.slowT = 99;
    run(g, 10);
    expect(p.kind).toBe('purple');
  });
});

describe('fortified shells', () => {
  it('a fortified stone needs two blunt hits to break', () => {
    const g = new GameState();
    const s = g.spawnSlime('stone', 100, { fort: true });
    expect(g.damage(s, 1, BLUNT)).toBeNull();
    expect(g.slimes).toContain(s);
    expect(g.damage(s, 1, BLUNT)).toHaveLength(2);
  });
  it('an unfortified stone breaks in one hit', () => {
    const g = new GameState();
    const s = g.spawnSlime('stone', 100);
    expect(g.damage(s, 1, BLUNT)).toHaveLength(2);
  });
});

describe('air push cap', () => {
  it('a slime can only be pushed back MAX_PUSH_TOTAL px in its life, so waves cannot be stalled forever', () => {
    const g = new GameState();
    g.place('air', NEAR_START);
    const s = g.spawnSlime('stone', 150);
    s.slowPct = 1; s.slowT = 999; // hold it still: only gusts move it
    s.pushed = MAX_PUSH_TOTAL - 10; // it has been pushed almost as far as it ever can be
    run(g, 6);
    expect(s.pushed).toBe(MAX_PUSH_TOTAL);
    expect(s.dist).toBeCloseTo(140, 0); // only the last 10px of push were allowed
  });
  it('children inherit how far their parent was pushed', () => {
    const g = new GameState();
    const r = g.spawnSlime('red', 100);
    r.pushed = 200;
    expect(g.damage(r, 1, SHARP)!.every((k) => k.pushed === 200)).toBe(true);
  });
});
