import { describe, it, expect } from 'vitest';
import { bubbleInfo, deviceSlots } from '../../src/game/slots';
import { initialState, place } from '../../src/game/state';
import { ch1_01 } from '../../src/levels/samples/ch1-01';
import { ch2_01 } from '../../src/levels/samples/ch2-01';

describe('deviceSlots', () => {
  it('shows ip, mask and gateway for a host, empty for pc2 in ch1-01', () => {
    const slots = deviceSlots(ch1_01, initialState(ch1_01), 'pc2');
    expect(slots.map((s) => s.ref.field)).toEqual(['ip', 'mask', 'gateway']);
    expect(slots.every((s) => s.value === undefined && !s.locked && s.placed === null)).toBe(true);
  });

  it('marks locked slots and shows base values', () => {
    const ip = deviceSlots(ch1_01, initialState(ch1_01), 'pc1').find((s) => s.ref.field === 'ip')!;
    expect(ip).toMatchObject({ locked: true, base: '192.168.1.10', value: '192.168.1.10' });
  });

  it('shows placed card values', () => {
    const r = place(ch1_01, initialState(ch1_01), 'ip-1-20', { device: 'pc2', iface: 'eth0', field: 'ip' });
    if (!r.ok) throw new Error();
    const ip = deviceSlots(ch1_01, r.state, 'pc2').find((s) => s.ref.field === 'ip')!;
    expect(ip).toMatchObject({ placed: 'ip-1-20', value: '192.168.1.20' });
  });

  it('shows router interfaces as locked ip and mask', () => {
    const slots = deviceSlots(ch2_01, initialState(ch2_01), 'r1');
    expect(slots.map((s) => `${s.ref.iface}.${s.ref.field}`)).toEqual(['lan.ip', 'lan.mask', 'wan.ip', 'wan.mask', 'wan.gateway']);
    expect(slots.every((s) => s.locked)).toBe(true);
  });

  it('has no slots for switches and the internet', () => {
    expect(deviceSlots(ch1_01, initialState(ch1_01), 'sw')).toEqual([]);
    expect(deviceSlots(ch2_01, initialState(ch2_01), 'internet')).toEqual([]);
  });
});

describe('bubbleInfo', () => {
  it('lists ip, mask and gateway of a host, with placed cards applied', () => {
    const r = place(ch1_01, initialState(ch1_01), 'ip-1-20', { device: 'pc2', iface: 'eth0', field: 'ip' });
    if (!r.ok) throw new Error();
    expect(bubbleInfo(ch1_01, r.state, 'pc2')).toEqual([
      { iface: 'eth0', lines: [['ip', '192.168.1.20'], ['mask', null], ['gateway', null]] },
    ]);
  });
  it('shows each router interface, gateway only where set', () => {
    expect(bubbleInfo(ch2_01, initialState(ch2_01), 'r1')).toEqual([
      { iface: 'lan', lines: [['ip', '192.168.1.1'], ['mask', '255.255.255.0']] },
      { iface: 'wan', lines: [['ip', '203.0.113.2'], ['mask', '255.255.255.0'], ['gateway', '203.0.113.1']] },
    ]);
  });
  it('has nothing for a switch', () => {
    expect(bubbleInfo(ch1_01, initialState(ch1_01), 'sw')).toEqual([]);
  });
});
