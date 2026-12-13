import { describe, it, expect } from 'vitest';
import { applyAttempt, energyUsed, moveCount, octetsToValue } from '../../src/levels/apply';
import { LevelSchema } from '../../src/levels/schema';
import { ch1_01 } from '../../src/levels/samples/ch1-01';
import { ch1_02 } from '../../src/levels/samples/ch1-02';
import { fixtureLevel } from './fixture';

const pc2Ip = { device: 'pc2', iface: 'eth0', field: 'ip' } as const;
const pc2 = (net: ReturnType<typeof applyAttempt>) => net.devices.find((d) => d.id === 'pc2')!.interfaces[0]!;

describe('applyAttempt', () => {
  it('writes a complete set of octets as a dotted address', () => {
    expect(pc2(applyAttempt(fixtureLevel(), fixtureLevel().solution)).ip).toBe('192.168.1.20');
  });

  it('leaves the field unset while an octet is blank', () => {
    const net = applyAttempt(fixtureLevel(), { inputs: [{ slot: pc2Ip, octets: [192, 168, 1, null] }], tools: [] });
    expect(pc2(net).ip).toBeUndefined();
  });

  it('uses the initial octets when the attempt does not mention an input', () => {
    const net = applyAttempt(ch1_02, { inputs: [], tools: [] });
    expect(pc2(net).ip).toBe('192.168.2.20');
  });

  it('throws FIXED_OCTET_CHANGED', () => {
    expect(() => applyAttempt(fixtureLevel(), { inputs: [{ slot: pc2Ip, octets: [10, 168, 1, 20] }], tools: [] })).toThrow(
      expect.objectContaining({ code: 'FIXED_OCTET_CHANGED' }),
    );
  });

  it('throws UNKNOWN_INPUT', () => {
    const slot = { device: 'pc1', iface: 'eth0', field: 'ip' } as const;
    expect(() => applyAttempt(fixtureLevel(), { inputs: [{ slot, octets: [192, 168, 1, 11] }], tools: [] })).toThrow(
      expect.objectContaining({ code: 'UNKNOWN_INPUT' }),
    );
  });

  it('throws UNKNOWN_TOOL', () => {
    expect(() => applyAttempt(fixtureLevel(), { inputs: [], tools: [{ tool: 'nope', by: 'pc1' }] })).toThrow(
      expect.objectContaining({ code: 'UNKNOWN_TOOL' }),
    );
  });

  it('does not mutate the level network', () => {
    const level = fixtureLevel();
    const before = structuredClone(level.network);
    applyAttempt(level, level.solution);
    expect(level.network).toEqual(before);
  });
});

describe('octetsToValue', () => {
  it('joins four octets and gives undefined for a blank', () => {
    expect(octetsToValue([10, 0, 0, 1])).toBe('10.0.0.1');
    expect(octetsToValue([10, 0, null, 1])).toBeUndefined();
  });
});

describe('energy and moves', () => {
  it('sums tool costs', () => {
    expect(energyUsed(fixtureLevel(), { inputs: [], tools: [{ tool: 'scan', by: 'pc1' }] })).toBe(1);
  });
  it('counts changed octets plus tools', () => {
    expect(moveCount(ch1_01, ch1_01.solution)).toBe(2);
    expect(moveCount(ch1_02, ch1_02.solution)).toBe(1);
    expect(moveCount(ch1_01, { inputs: [], tools: [] })).toBe(0);
    expect(moveCount(fixtureLevel(), { ...fixtureLevel().solution, tools: [{ tool: 'scan', by: 'pc1' }] })).toBe(3);
  });
});

describe('LevelSchema', () => {
  it('accepts the fixture', () => {
    expect(LevelSchema.safeParse(fixtureLevel()).success).toBe(true);
  });
  it('rejects fakeDhcp tool without pool', () => {
    const level = { ...fixtureLevel(), tools: [{ id: 'fd', tool: 'fakeDhcp', cost: 2 }] };
    expect(LevelSchema.safeParse(level).success).toBe(false);
  });
  it('rejects a blank octet in a fixed position', () => {
    const level = fixtureLevel();
    const bad = { ...level, inputs: [{ ...level.inputs[0]!, initial: [192, null, null, null] }] };
    expect(LevelSchema.safeParse(bad).success).toBe(false);
  });
  it('rejects a dhcp input', () => {
    const level = fixtureLevel();
    const bad = { ...level, inputs: [{ ...level.inputs[0]!, slot: { ...pc2Ip, field: 'dhcp' } }] };
    expect(LevelSchema.safeParse(bad).success).toBe(false);
  });
});
