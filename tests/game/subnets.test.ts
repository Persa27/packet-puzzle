import { describe, it, expect } from 'vitest';
import { networkKey, deviceNetworks, networkColors } from '../../src/game/subnets';
import { initialEntries, setOctet } from '../../src/game/state';
import { ch1_01 } from '../helpers/scenes';

describe('subnets', () => {
  it('computes a network key', () => {
    expect(networkKey('192.168.1.20', '255.255.255.0')).toBe('192.168.1.0/24');
    expect(networkKey('10.1.2.3', '255.0.0.0')).toBe('10.0.0.0/8');
  });
  it('returns null for invalid or missing values', () => {
    expect(networkKey(undefined, '255.255.255.0')).toBeNull();
    expect(networkKey('192.168.1.256', '255.255.255.0')).toBeNull();
    expect(networkKey('192.168.1.1', '255.0.255.0')).toBeNull();
  });
  it('puts pc1 and pc2 in the same network after typing the octets', () => {
    const ip = { device: 'pc2', iface: 'eth0', field: 'ip' } as const;
    const s = setOctet(ch1_01.inputs, setOctet(ch1_01.inputs, { entries: initialEntries(ch1_01.inputs) }, ip, 2, '1'), ip, 3, '20');
    const nets = deviceNetworks(ch1_01, s.entries);
    expect(nets.get('pc1')).toEqual(['192.168.1.0/24']);
    expect(nets.get('pc2')).toEqual(nets.get('pc1'));
    expect(deviceNetworks(ch1_01, initialEntries(ch1_01.inputs)).get('pc2')).toEqual([]);
  });
  it('gives distinct colors to the networks on the board', () => {
    const colors = networkColors(['192.168.2.0/24', '192.168.1.0/24', '203.0.113.0/24']);
    expect(new Set(colors.values()).size).toBe(3);
    expect(colors.get('192.168.1.0/24')).toMatch(/^#[0-9a-f]{6}$/);
  });
  it('assigns colors independent of input order', () => {
    const a = networkColors(['192.168.1.0/24', '192.168.2.0/24']);
    const b = networkColors(['192.168.2.0/24', '192.168.1.0/24']);
    expect(a).toEqual(b);
  });
});
