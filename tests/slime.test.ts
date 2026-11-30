import { describe, it, expect } from 'vitest';
import { popResult, totalLayers } from '../src/game/slime';

describe('pop model', () => {
  it('green pops', () => expect(popResult('green', 1, false)).toEqual({ survivors: [], layersPopped: 1, blocked: false }));
  it('blue -> green', () => expect(popResult('blue', 1, false).survivors).toEqual(['green']));
  it('red splits', () => {
    const r = popResult('red', 1, false);
    expect(r.survivors).toEqual(['purple', 'purple']);
    expect(r.layersPopped).toBe(1);
  });
  it('overkill goes into every child', () => {
    const r = popResult('red', 2, false);
    expect(r.survivors).toEqual(['blue', 'blue']);
    expect(r.layersPopped).toBe(3);
  });
  it('red fully popped', () => expect(popResult('red', 4, false)).toEqual({ survivors: [], layersPopped: 7, blocked: false }));
  it('stone blocks non-breakers', () => expect(popResult('stone', 1, false).blocked).toBe(true));
  it('stone shell absorbs whole hit', () => {
    const r = popResult('stone', 5, true);
    expect(r.survivors).toEqual(['purple', 'purple']);
    expect(r.layersPopped).toBe(1);
  });
  it('totals', () => {
    expect(totalLayers('red')).toBe(7);
    expect(totalLayers('stone')).toBe(7);
    expect(totalLayers('orange')).toBe(4);
  });
});
