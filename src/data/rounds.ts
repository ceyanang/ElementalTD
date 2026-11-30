import type { SlimeKind } from './slimes';

export type SpawnGroup = { kind: SlimeKind; count: number; gap: number };

export const ROUNDS: SpawnGroup[][] = [
  [{ kind: 'green', count: 20, gap: 0.8 }],
  [{ kind: 'green', count: 30, gap: 0.6 }],
  [{ kind: 'green', count: 20, gap: 0.6 }, { kind: 'blue', count: 10, gap: 0.7 }],
  [{ kind: 'green', count: 10, gap: 0.5 }, { kind: 'blue', count: 25, gap: 0.6 }],
  [{ kind: 'blue', count: 30, gap: 0.5 }, { kind: 'purple', count: 5, gap: 0.8 }],
  [{ kind: 'purple', count: 20, gap: 0.7 }, { kind: 'blue', count: 10, gap: 0.5 }],
  [{ kind: 'purple', count: 15, gap: 0.6 }, { kind: 'orange', count: 10, gap: 0.6 }],
  [{ kind: 'orange', count: 20, gap: 0.6 }, { kind: 'stone', count: 5, gap: 1.0 }],
  [{ kind: 'orange', count: 20, gap: 0.5 }, { kind: 'red', count: 10, gap: 0.8 }],
  [{ kind: 'red', count: 15, gap: 0.7 }, { kind: 'stone', count: 10, gap: 0.9 }, { kind: 'orange', count: 20, gap: 0.4 }],
];
