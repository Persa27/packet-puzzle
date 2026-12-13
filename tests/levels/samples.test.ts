import { describe, it, expect } from 'vitest';
import { isCleared, levels } from '../../src/levels';
import { ch1_01 } from '../../src/levels/samples/ch1-01';
import { ch2_01 } from '../../src/levels/samples/ch2-01';

describe('samples', () => {
  it('are ordered ch1-01, ch1-02, ch2-01', () => {
    expect(levels.map((l) => l.id)).toEqual(['ch1-01', 'ch1-02', 'ch2-01']);
  });
  it('ch1-01 accepts any free host number', () => {
    const slot = { device: 'pc2', iface: 'eth0', field: 'ip' } as const;
    expect(isCleared(ch1_01, { inputs: [{ slot, octets: [192, 168, 1, 99] }], tools: [] })).toBe(true);
  });
  it('ch2-01 keeps the server out of the puzzle', () => {
    expect(ch2_01.inputs.map((i) => i.slot.device)).toEqual(['pc1']);
  });
  it('no level asks for more than 4 octets', () => {
    for (const l of levels) expect(l.inputs.reduce((n, i) => n + i.editable.length, 0)).toBeLessThanOrEqual(4);
  });
});
