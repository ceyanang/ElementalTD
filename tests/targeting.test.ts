import { describe, it, expect } from 'vitest';
import { pickTargets } from '../src/game/targeting';

const o = { x: 0, y: 0 };
const s = [
  { id: 'a', kind: 'green' as const, dist: 100, pos: { x: 50, y: 0 } },
  { id: 'b', kind: 'red' as const, dist: 50, pos: { x: 80, y: 0 } },
  { id: 'c', kind: 'red' as const, dist: 80, pos: { x: 10, y: 0 } },
  { id: 'd', kind: 'orange' as const, dist: 500, pos: { x: 900, y: 0 } },
];
const ids = (r: { id: string }[]) => r.map((x) => x.id);

describe('pickTargets', () => {
  it('first', () => expect(ids(pickTargets('first', o, 100, s))).toEqual(['a']));
  it('last', () => expect(ids(pickTargets('last', o, 100, s))).toEqual(['b']));
  it('strong ties go to furthest', () => expect(ids(pickTargets('strong', o, 100, s))).toEqual(['c']));
  it('close', () => expect(ids(pickTargets('close', o, 100, s))).toEqual(['c']));
  it('count limits', () => expect(pickTargets('first', o, 100, s, 2)).toHaveLength(2));
  it('infinite range sees all', () => expect(ids(pickTargets('first', o, Infinity, s))).toEqual(['d']));
});
