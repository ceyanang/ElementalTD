import { WARRIORS, type Stats, type WarriorKind } from '../data/warriors';

export type Tiers = [number, number, number];
export type BuyCheck = { ok: boolean; reason?: 'maxed' | 'locked' | 'capped' };

export function canBuy(tiers: Tiers, path: 0 | 1 | 2): BuyCheck {
  const t = tiers[path];
  if (t >= 5) return { ok: false, reason: 'maxed' };
  const others = tiers.filter((_, i) => i !== path);
  if (t === 0 && others.every((o) => o > 0)) return { ok: false, reason: 'locked' };
  if (t + 1 >= 3 && others.some((o) => o >= 3)) return { ok: false, reason: 'capped' };
  return { ok: true };
}

export function computeStats(kind: WarriorKind, tiers: Tiers): Stats {
  const def = WARRIORS[kind];
  const s: Stats = { ...def.base };
  const adds: Partial<Record<keyof Stats, number>> = {};
  const pcts: Partial<Record<keyof Stats, number>> = {};
  const sets: Partial<Record<keyof Stats, number | boolean>> = {};
  const muls: Partial<Record<keyof Stats, number>>[] = [{}, {}, {}];

  def.paths.forEach((path, pi) => {
    for (let ti = 0; ti < tiers[pi]; ti++) {
      for (const m of path.tiers[ti].mods) {
        if (m.op === 'add') adds[m.stat] = (adds[m.stat] ?? 0) + (m.value as number);
        else if (m.op === 'addPct') pcts[m.stat] = (pcts[m.stat] ?? 0) + (m.value as number);
        else if (m.op === 'set') sets[m.stat] = m.value;
        else muls[pi][m.stat] = m.value as number; // latest mul per path wins
      }
    }
  });

  const rec = s as Record<keyof Stats, number | boolean>;
  for (const k in adds) rec[k as keyof Stats] = (rec[k as keyof Stats] as number) + adds[k as keyof Stats]!;
  for (const k in pcts) {
    const key = k as keyof Stats, p = pcts[key]!;
    rec[key] = key === 'interval' ? (rec[key] as number) / (1 + p) : (rec[key] as number) * (1 + p);
  }
  for (const k in sets) rec[k as keyof Stats] = sets[k as keyof Stats]!;
  for (const pm of muls) {
    for (const k in pm) {
      const key = k as keyof Stats, m = pm[key]!;
      rec[key] = key === 'interval' ? (rec[key] as number) / m : (rec[key] as number) * m;
    }
  }
  return s;
}

export function upgradeCost(kind: WarriorKind, path: 0 | 1 | 2, tier: number): number {
  return WARRIORS[kind].paths[path].tiers[tier].cost;
}
