import { describe, it, expect } from 'vitest';
import { bubbleInfo, deviceSlots } from '../../src/game/slots';
import { initialEntries, setOctet } from '../../src/game/state';
import { ch1_01, ch2_01 } from '../helpers/scenes';

const ip = { device: 'pc2', iface: 'eth0', field: 'ip' } as const;

describe('deviceSlots', () => {
  it('shows an editable ip and a fixed mask for pc2 in ch1-01', () => {
    const slots = deviceSlots(ch1_01, initialEntries(ch1_01.inputs), 'pc2');
    expect(slots.map((s) => s.ref.field)).toEqual(['ip', 'mask', 'gateway']);
    expect(slots[0]).toMatchObject({ value: undefined, input: { texts: ['192', '168', '', ''], editable: [false, false, true, true] } });
    expect(slots[1]).toMatchObject({ value: '255.255.255.0', input: null });
    expect(slots[2]).toMatchObject({ value: undefined, input: null });
  });

  it('shows the typed value once every octet is filled', () => {
    let s = setOctet(ch1_01.inputs, { entries: initialEntries(ch1_01.inputs) }, ip, 2, '1');
    s = setOctet(ch1_01.inputs, s, ip, 3, '20');
    expect(deviceSlots(ch1_01, s.entries, 'pc2')[0]!.value).toBe('192.168.1.20');
  });

  it('shows router interfaces as fixed ip and mask', () => {
    const slots = deviceSlots(ch2_01, initialEntries(ch2_01.inputs), 'r1');
    expect(slots.map((s) => `${s.ref.iface}.${s.ref.field}`)).toEqual(['lan.ip', 'lan.mask', 'wan.ip', 'wan.mask', 'wan.gateway']);
    expect(slots.every((s) => s.input === null)).toBe(true);
  });

  it('has no slots for switches and the internet', () => {
    expect(deviceSlots(ch1_01, initialEntries(ch1_01.inputs), 'sw')).toEqual([]);
    expect(deviceSlots(ch2_01, initialEntries(ch2_01.inputs), 'internet')).toEqual([]);
  });
});

describe('bubbleInfo', () => {
  const lines = (blocks: ReturnType<typeof bubbleInfo>) =>
    blocks.map((b) => ({ iface: b.iface, lines: b.lines.map((l) => [l.slot.field, l.value, l.input !== null]) }));

  it('lists ip, mask and gateway of a host; the typed field carries its input', () => {
    expect(lines(bubbleInfo(ch1_01, initialEntries(ch1_01.inputs), 'pc2'))).toEqual([
      { iface: 'eth0', lines: [['ip', null, true], ['mask', '255.255.255.0', false], ['gateway', null, false]] },
    ]);
  });
  it('shows each router interface as fixed, gateway only where set', () => {
    expect(lines(bubbleInfo(ch2_01, initialEntries(ch2_01.inputs), 'r1'))).toEqual([
      { iface: 'lan', lines: [['ip', '192.168.1.1', false], ['mask', '255.255.255.0', false]] },
      { iface: 'wan', lines: [['ip', '203.0.113.2', false], ['mask', '255.255.255.0', false], ['gateway', '203.0.113.1', false]] },
    ]);
  });
  it('shows the internet as fixed and has nothing for a switch', () => {
    expect(bubbleInfo(ch2_01, initialEntries(ch2_01.inputs), 'internet').every((b) => b.lines.every((l) => l.input === null))).toBe(true);
    expect(bubbleInfo(ch1_01, initialEntries(ch1_01.inputs), 'sw')).toEqual([]);
  });
  it('shows only the name of a device known by name', () => {
    const net = { ...ch2_01.network, devices: ch2_01.network.devices.map((d) => (d.id === 'server' ? { ...d, hostname: 'shop.example' } : d)) };
    const scene = { ...ch2_01, network: net };
    expect(lines(bubbleInfo(scene, initialEntries(ch2_01.inputs), 'server'))).toEqual([{ iface: 'eth0', lines: [['name', 'shop.example', false]] }]);
  });
  it('lists no settings for a device known by name, so its address stays hidden', () => {
    const net = { ...ch2_01.network, devices: ch2_01.network.devices.map((d) => (d.id === 'server' ? { ...d, hostname: 'shop.example' } : d)) };
    expect(deviceSlots({ ...ch2_01, network: net }, initialEntries(ch2_01.inputs), 'server')).toEqual([]);
  });
});
