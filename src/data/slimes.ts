export type SlimeKind =
  | 'green' | 'blue' | 'purple' | 'orange' | 'yellow' | 'red'
  | 'stone' | 'iron' | 'crystal'
  | 'golem' | 'titan' | 'colossus';

/** Damage types. Nature is sharp; Earth, Water and Air are blunt. Magic is reserved for later elements. */
export type DamageType = 'sharp' | 'blunt' | 'magic';

export const BASE_SPEED = 60; // logical px/s for speed 1.0

export type SlimeDef = {
  speed: number;
  children: SlimeKind[];
  /** A shell is one layer that absorbs a whole hit once it is breakable. */
  shell?: true;
  /** Damage types this slime shrugs off. A hit is blocked only if every type it carries is listed here. */
  immune?: DamageType[];
  /** Boss-tier slimes have hit points instead of one layer; they pop into their children at 0 HP. */
  hp?: number;
  /** Lives lost if it reaches the end. Defaults to its total layers; bosses set it explicitly. */
  leak?: number;
};

/*
 * BTD6 equivalents (for balancing):
 *   green=Red  blue=Blue  purple=Green  orange=Yellow  yellow=Pink
 *   red=(split)  stone=Lead  iron=Black-ish (blunt-proof)  crystal=Ceramic
 *   golem=MOAB  titan=BFB  colossus=ZOMG
 */
export const SLIMES: Record<SlimeKind, SlimeDef> = {
  green: { speed: 1.0, children: [] },
  blue: { speed: 1.3, children: ['green'] },
  purple: { speed: 0.9, children: ['blue'] },
  orange: { speed: 1.7, children: ['purple'] },
  yellow: { speed: 2.1, children: ['orange'] },
  red: { speed: 1.4, children: ['purple', 'purple'] },
  stone: { speed: 0.7, children: ['purple', 'purple'], shell: true, immune: ['sharp'] },
  iron: { speed: 0.8, children: ['orange', 'orange'], shell: true, immune: ['blunt'] },
  crystal: { speed: 1.6, children: ['red', 'red'] },
  golem: { speed: 0.8, children: ['crystal', 'crystal', 'crystal', 'crystal'], hp: 200, leak: 25 },
  titan: { speed: 0.55, children: ['golem', 'golem', 'golem', 'golem'], hp: 450, leak: 50 },
  colossus: { speed: 0.4, children: ['titan', 'titan', 'titan', 'titan'], hp: 2500, leak: 100 },
};

export const isBoss = (k: SlimeKind): boolean => SLIMES[k].hp !== undefined;

/** Seconds between regrow steps for slimes with the regrow trait. */
export const REGROW_EVERY = 3;
/** Bosses lose this share of every push, and cannot be frozen or stunned. */
export const BOSS_PUSH_SCALE = 0.25;
/** Money earned per hit point of boss damage dealt. */
export const BOSS_PAY_PER_HP = 0.25;
/** Total distance (px) Air can push any one slime back over its life, so gusts can't stall a wave forever. */
export const MAX_PUSH_TOTAL = 360;
