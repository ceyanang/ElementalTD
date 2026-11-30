export type SlimeKind = 'green' | 'blue' | 'purple' | 'orange' | 'red' | 'stone';

export const BASE_SPEED = 60; // logical px/s for speed 1.0

export const SLIMES: Record<SlimeKind, { speed: number; children: SlimeKind[]; shell?: true }> = {
  green: { speed: 1.0, children: [] },
  blue: { speed: 1.3, children: ['green'] },
  purple: { speed: 0.9, children: ['blue'] },
  orange: { speed: 1.7, children: ['purple'] },
  red: { speed: 1.4, children: ['purple', 'purple'] },
  stone: { speed: 0.7, children: ['purple', 'purple'], shell: true },
};
