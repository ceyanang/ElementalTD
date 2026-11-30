/**
 * A frugal, deterministic player used to check balance: it places warriors on the best-covering spots
 * and always buys the cheapest next step of its build plan. It never uses the admin code.
 */
import { WARRIORS, type WarriorKind } from '../../src/data/warriors';
import { GameState, type Warrior } from '../../src/game/state';
import { ROUNDS } from '../../src/data/rounds';
import { canBuy } from '../../src/game/upgrades';
import { MAP_H, MAP_W } from '../../src/data/map';
import type { Vec } from '../../src/game/path';

export type Build = { kind: WarriorKind; ups: (0 | 1 | 2)[] };
const rep = (p: 0 | 1 | 2, n: number): (0 | 1 | 2)[] => Array(n).fill(p);

export const DEFAULT_PLAN: Build[] = [
  { kind: 'nature', ups: [2, 2, ...rep(1, 5)] },
  { kind: 'nature', ups: [2, 2, ...rep(0, 5)] },
  { kind: 'earth', ups: [2, 2, ...rep(0, 5)] },
  { kind: 'water', ups: [2, 2, ...rep(0, 5)] },
  { kind: 'air', ups: [...rep(2, 5), 1, 1] },
  { kind: 'water', ups: [2, 2, ...rep(1, 5)] },
  { kind: 'earth', ups: [2, 2, ...rep(1, 5)] },
  { kind: 'nature', ups: [2, 2, ...rep(1, 5)] },
  { kind: 'water', ups: [2, 2, ...rep(0, 5)] },
  { kind: 'earth', ups: [2, 2, ...rep(0, 5)] },
  { kind: 'air', ups: [2, 2, 0, 0, 0] },
  { kind: 'nature', ups: [2, 2, ...rep(0, 5)] },
  // Late game: with the opening plan finished the bot keeps adding fully upgraded warriors.
  ...Array.from({ length: 18 }, (_, i): Build => {
    const kind = (['water', 'earth', 'nature', 'water', 'earth', 'nature', 'air'] as const)[i % 7];
    return { kind, ups: kind === 'air' ? [2, 2, 2, 2, 2] : [2, 2, ...rep(kind === 'nature' ? 1 : 0, 5)] };
  }),
];

/** The bot fills this many warrior slots before it spends anything on upgrades. */
const OPENING_SLOTS = 5;

/** All valid spots, scored by how much path they cover at `range`. */
function spotsFor(range: number): { pos: Vec; score: number }[] {
  const probe = new GameState();
  probe.economy.money = 1e9;
  const pts: Vec[] = [];
  for (let d = 0; d < probe.path.length; d += 8) pts.push(probe.path.pointAt(d));
  const out: { pos: Vec; score: number }[] = [];
  for (let y = 16; y < MAP_H; y += 8) for (let x = 16; x < MAP_W; x += 8) {
    const pos = { x, y };
    if (!probe.canPlace('nature', pos)) continue;
    out.push({ pos, score: pts.filter((p) => Math.hypot(p.x - x, p.y - y) <= range).length });
  }
  return out.sort((a, b) => b.score - a.score);
}

export type BotResult = { won: boolean; round: number; lives: number; log: string[]; maxTicks: number };

export function runBot(plan: Build[] = DEFAULT_PLAN, opts: { rounds?: number; verbose?: boolean } = {}): BotResult {
  const g = new GameState();
  const maxRound = opts.rounds ?? ROUNDS.length;
  const spots: Record<number, { pos: Vec; score: number }[]> = {};
  const placed: (Warrior | null)[] = plan.map(() => null);
  const used: Vec[] = [];
  const log: string[] = [];
  let maxTicks = 0;

  const spotFor = (kind: WarriorKind): Vec | null => {
    const range = WARRIORS[kind].base.range;
    spots[range] ??= spotsFor(range);
    const free = (s: { pos: Vec }) => used.every((u) => Math.hypot(u.x - s.pos.x, u.y - s.pos.y) >= 30) && g.canPlace(kind, s.pos);
    // Support towers sit among the damage dealers so their buffs reach them.
    if (kind === 'air') {
      const near = (s: { pos: Vec }) => used.filter((u) => Math.hypot(u.x - s.pos.x, u.y - s.pos.y) <= range).length;
      const hit = spots[range].find((s) => near(s) >= Math.min(3, used.length) && free(s));
      if (hit) return hit.pos;
    }
    return spots[range].find(free)?.pos ?? null;
  };

  const spendAll = () => {
    for (;;) {
      let best: { cost: number; act: () => void } | null = null;
      const nextUnplaced = placed.findIndex((w) => !w);
      if (nextUnplaced >= 0 && nextUnplaced < OPENING_SLOTS) {
        // Opening: fill the first slots before spending on upgrades; save up if we can't afford the next one.
        const kind = plan[nextUnplaced].kind;
        if (!g.economy.canAfford(WARRIORS[kind].cost)) return;
        const pos = spotFor(kind);
        const w = pos ? g.place(kind, pos) : null;
        if (!w || !pos) return;
        placed[nextUnplaced] = w; used.push(pos);
        continue;
      }
      if (nextUnplaced >= 0) {
        const kind = plan[nextUnplaced].kind;
        const cost = WARRIORS[kind].cost;
        best = { cost, act: () => {
          const pos = spotFor(kind);
          if (!pos) return;
          const w = g.place(kind, pos);
          if (w) { placed[nextUnplaced] = w; used.push(pos); }
        } };
      }
      placed.forEach((w, i) => {
        if (!w) return;
        const done = w.tiers[0] + w.tiers[1] + w.tiers[2];
        const path = plan[i].ups[done];
        if (path === undefined || !canBuy(w.tiers, path).ok) return;
        const cost = WARRIORS[w.kind].paths[path].tiers[w.tiers[path]].cost;
        if (!best || cost < best.cost) best = { cost, act: () => { g.upgrade(w.id, path); } };
      });
      if (!best || !g.economy.canAfford((best as { cost: number }).cost)) return;
      const before = g.economy.money;
      (best as { act: () => void }).act();
      if (g.economy.money === before) return; // nothing happened (no spot)
    }
  };

  while (g.phase !== 'won' && g.phase !== 'lost' && g.round < maxRound) {
    spendAll();
    const livesBefore = g.lives, moneyBefore = g.economy.money;
    g.startRound();
    let n = 0;
    while (g.phase === 'wave' && n < 60 * 900) { g.tick(); n++; }
    maxTicks = Math.max(maxTicks, n);
    const line = `r${String(g.round).padStart(2)}: -${String(livesBefore - g.lives).padStart(3)} lives (${g.lives} left) +$${g.economy.money - moneyBefore} bank $${g.economy.money} ${(n / 60).toFixed(0)}s  ${g.warriors.map((w) => w.kind[0] + w.tiers.join('')).join(' ')}`;
    log.push(line);
    if (opts.verbose) console.log(line);
    if (g.phase === 'wave') break; // timed out
  }
  return { won: g.phase === 'won' || (g.round >= maxRound && g.phase !== 'lost'), round: g.round, lives: g.lives, log, maxTicks };
}
