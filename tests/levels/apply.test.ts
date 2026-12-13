import { describe, it, expect } from 'vitest';
import { applyInputs, octetsToValue } from '../../src/levels/apply';
import { InputSchema } from '../../src/levels/schema';
import { ch1_01, ch1_02 } from '../helpers/scenes';

const pc2Ip = { device: 'pc2', iface: 'eth0', field: 'ip' } as const;
const pc2 = (net: ReturnType<typeof applyInputs>) => net.devices.find((d) => d.id === 'pc2')!.interfaces[0]!;

describe('applyInputs', () => {
  it('writes a complete set of octets as a dotted address', () => {
    expect(pc2(applyInputs(ch1_01.network, ch1_01.inputs, ch1_01.solution)).ip).toBe('192.168.1.20');
  });

  it('leaves the field unset while an octet is blank', () => {
    expect(pc2(applyInputs(ch1_01.network, ch1_01.inputs, [{ slot: pc2Ip, octets: [192, 168, 1, null] }])).ip).toBeUndefined();
  });

  it('uses the initial octets for an input without a value', () => {
    expect(pc2(applyInputs(ch1_02.network, ch1_02.inputs, [])).ip).toBe('192.168.2.20');
  });

  it('does not mutate the network', () => {
    const before = structuredClone(ch1_01.network);
    applyInputs(ch1_01.network, ch1_01.inputs, ch1_01.solution);
    expect(ch1_01.network).toEqual(before);
  });
});

describe('octetsToValue', () => {
  it('joins four octets and gives undefined for a blank', () => {
    expect(octetsToValue([10, 0, 0, 1])).toBe('10.0.0.1');
    expect(octetsToValue([10, 0, null, 1])).toBeUndefined();
  });
});

describe('InputSchema', () => {
  it('accepts a typed address', () => {
    expect(InputSchema.safeParse(ch1_01.inputs[0]).success).toBe(true);
  });
  it('rejects a blank octet in a fixed position', () => {
    expect(InputSchema.safeParse({ ...ch1_01.inputs[0]!, initial: [192, null, null, null] }).success).toBe(false);
  });
  it('rejects a dhcp input', () => {
    expect(InputSchema.safeParse({ ...ch1_01.inputs[0]!, slot: { ...pc2Ip, field: 'dhcp' } }).success).toBe(false);
  });
});
