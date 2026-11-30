import { SLIMES, type SlimeKind } from '../data/slimes';

export function totalLayers(kind: SlimeKind): number {
  return 1 + SLIMES[kind].children.reduce((s, c) => s + totalLayers(c), 0);
}

export type PopResult = { survivors: SlimeKind[]; layersPopped: number; blocked: boolean };

/** Apply a hit of `pop` layers. Leftover pop carries into every child. */
export function popResult(kind: SlimeKind, pop: number, breaksStone: boolean): PopResult {
  const def = SLIMES[kind];
  if (pop <= 0) return { survivors: [kind], layersPopped: 0, blocked: false };
  if (def.shell) {
    if (!breaksStone) return { survivors: [kind], layersPopped: 0, blocked: true };
    return { survivors: [...def.children], layersPopped: 1, blocked: false };
  }
  const out: PopResult = { survivors: [], layersPopped: 1, blocked: false };
  for (const child of def.children) {
    const r = popResult(child, pop - 1, breaksStone);
    out.survivors.push(...r.survivors);
    out.layersPopped += r.layersPopped;
  }
  return out;
}
