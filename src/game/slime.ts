import { SLIMES, type DamageType, type SlimeKind } from '../data/slimes';

export function totalLayers(kind: SlimeKind): number {
  return 1 + SLIMES[kind].children.reduce((s, c) => s + totalLayers(c), 0);
}

/** Lives lost when this slime reaches the end of the path. */
export function leakCost(kind: SlimeKind): number {
  return SLIMES[kind].leak ?? totalLayers(kind);
}

/** True when every damage type the attack carries is one this slime is immune to. */
export function isBlocked(kind: SlimeKind, types: DamageType[]): boolean {
  const imm = SLIMES[kind].immune;
  return !!imm && types.length > 0 && types.every((t) => imm.includes(t));
}

export type PopResult = { survivors: SlimeKind[]; layersPopped: number; blocked: boolean };

/**
 * Apply a hit of `pop` layers carrying `types`. Leftover pop carries into every child.
 * Boss-tier slimes are handled by the game state (they use hit points), not here.
 */
export function popResult(kind: SlimeKind, pop: number, types: DamageType[]): PopResult {
  const def = SLIMES[kind];
  if (pop <= 0) return { survivors: [kind], layersPopped: 0, blocked: false };
  if (isBlocked(kind, types)) return { survivors: [kind], layersPopped: 0, blocked: true };
  if (def.shell) return { survivors: [...def.children], layersPopped: 1, blocked: false };
  const out: PopResult = { survivors: [], layersPopped: 1, blocked: false };
  for (const child of def.children) {
    const r = popResult(child, pop - 1, types);
    out.survivors.push(...r.survivors);
    out.layersPopped += r.layersPopped;
  }
  return out;
}

/** The kind one regrow step above `kind` on the single-child chain below `cap`, or null if there is none. */
export function regrowStep(cap: SlimeKind, kind: SlimeKind): SlimeKind | null {
  let cur = cap;
  while (cur !== kind) {
    const ch = SLIMES[cur].children;
    if (ch.length !== 1 || SLIMES[cur].shell) return null;
    if (ch[0] === kind) return cur;
    cur = ch[0];
  }
  return null;
}
