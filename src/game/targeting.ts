import type { SlimeKind } from '../data/slimes';
import type { Vec } from './path';
import { totalLayers } from './slime';

export type TargetMode = 'first' | 'last' | 'strong' | 'close';
export const TARGET_MODES: TargetMode[] = ['first', 'last', 'strong', 'close'];

type Targetable = { pos: Vec; dist: number; kind: SlimeKind; camo?: boolean };

export function inRange(origin: Vec, range: number, p: Vec): boolean {
  return range === Infinity || Math.hypot(p.x - origin.x, p.y - origin.y) <= range;
}

/** Camo slimes can only be targeted by attackers that can detect them. */
export const canSee = (s: { camo?: boolean }, detect: boolean): boolean => detect || !s.camo;

export function pickTargets<T extends Targetable>(mode: TargetMode, origin: Vec, range: number, slimes: T[], count = 1, detect = false): T[] {
  const cand = slimes.filter((s) => canSee(s, detect) && inRange(origin, range, s.pos));
  const d = (s: T) => Math.hypot(s.pos.x - origin.x, s.pos.y - origin.y);
  const cmp: Record<TargetMode, (a: T, b: T) => number> = {
    first: (a, b) => b.dist - a.dist,
    last: (a, b) => a.dist - b.dist,
    strong: (a, b) => totalLayers(b.kind) - totalLayers(a.kind) || b.dist - a.dist,
    close: (a, b) => d(a) - d(b),
  };
  return cand.sort(cmp[mode]).slice(0, count);
}
