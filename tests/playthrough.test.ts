import { it, expect } from 'vitest';
import { GameState } from '../src/game/state';
import type { WarriorKind } from '../src/data/warriors';

it('a sensible hand-placed defence clears the first 10 rounds without admin', () => {
  const g = new GameState();
  const plan: [WarriorKind, { x: number; y: number }][] = [
    ['nature', { x: 80, y: 152 }], ['nature', { x: 208, y: 72 }], ['earth', { x: 208, y: 240 }],
    ['water', { x: 400, y: 200 }], ['nature', { x: 300, y: 300 }], ['air', { x: 300, y: 380 }], ['water', { x: 600, y: 250 }],
  ];
  g.economy.money = 1e6;
  for (const [k, p] of plan) expect(g.canPlace(k, p), `${k} at ${p.x},${p.y}`).toBe(true);
  g.economy.money = 650;
  const log: string[] = [];
  for (let r = 0; r < 10; r++) {
    for (const [k, p] of plan) {
      if (g.warriors.some((w) => w.pos.x === p.x && w.pos.y === p.y)) continue;
      if (!g.place(k, p)) break; // save up for the next one in order
    }
    if (g.warriors.length === plan.length || r >= 4) {
      for (const w of g.warriors) for (const path of [0, 0, 2, 2, 0] as const) g.upgrade(w.id, path);
    }
    const lives = g.lives;
    g.startRound();
    let n = 0;
    while (g.phase === 'wave' && n++ < 60 * 240) g.tick();
    log.push(`r${g.round}: -${lives - g.lives} lives, $${g.economy.money}, ${g.warriors.map((w) => w.kind[0] + w.tiers.join('')).join(' ')}`);
    if (g.phase === 'lost') break;
  }
  console.log(log.join('\n'));
  expect(g.phase).toBe('build');
  expect(g.round).toBe(10);
  expect(g.lives).toBeGreaterThan(90);
});
