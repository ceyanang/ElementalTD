import { describe, it, expect } from 'vitest';
import { ROUNDS } from '../src/data/rounds';
import { SLIMES, isBoss, type SlimeKind } from '../src/data/slimes';
import { runBot } from './helpers/bot';

const firstRound = (kind: SlimeKind, flag?: 'camo' | 'regrow' | 'fort') =>
  ROUNDS.findIndex((r) => r.some((g) => g.kind === kind && (!flag || g[flag]))) + 1;

describe('round data', () => {
  it('has 80 rounds and only known slimes', () => {
    expect(ROUNDS).toHaveLength(80);
    for (const r of ROUNDS) for (const g of r) {
      expect(SLIMES[g.kind], g.kind).toBeDefined();
      expect(g.count).toBeGreaterThan(0);
      expect(g.gap).toBeGreaterThan(0);
    }
  });

  it('introduces each slime and trait at its planned round', () => {
    expect(firstRound('yellow')).toBe(11);
    expect(firstRound('green', 'regrow') || firstRound('blue', 'regrow')).toBe(14);
    expect(firstRound('iron')).toBe(18);
    expect(firstRound('orange', 'camo')).toBe(22);
    expect(firstRound('crystal')).toBe(26);
    expect(firstRound('golem')).toBe(40);
    expect(firstRound('titan')).toBe(63);
    expect(firstRound('colossus')).toBe(78);
  });

  it('never skips a tier: bosses appear only after their children are common', () => {
    for (const k of Object.keys(SLIMES) as SlimeKind[]) {
      if (!isBoss(k)) continue;
      for (const c of SLIMES[k].children) expect(firstRound(c)).toBeLessThan(firstRound(k));
    }
  });
});

describe('balance bot', () => {
  it('a frugal bot with a mixed build clears all 80 rounds without the admin code', () => {
    // Run with BALANCE_LOG=1 to print the round-by-round log.
    const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
    const r = runBot(undefined, { verbose: !!env?.BALANCE_LOG });
    if (!r.won) console.log(r.log.slice(-6).join('\n'));
    expect(r.won).toBe(true);
  }, 120_000);
});
