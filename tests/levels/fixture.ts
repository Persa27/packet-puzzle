import type { Level } from '../../src/levels/schema';

const M = '255.255.255.0';

/** pc1 (fixed) and pc2 (empty) on one switch, plus a rogue-DHCP-capable attacker for tool tests. */
export function fixtureLevel(): Level {
  return {
    id: 'test-01',
    chapter: 1,
    mode: 'defense',
    title: 'level.test01.title',
    network: {
      devices: [
        { id: 'pc1', kind: 'pc', interfaces: [{ id: 'eth0', ip: '192.168.1.10', mask: M }] },
        { id: 'pc2', kind: 'pc', interfaces: [{ id: 'eth0' }] },
        { id: 'sw', kind: 'switch', interfaces: [{ id: 'p1' }, { id: 'p2' }] },
      ],
      links: [
        { a: { device: 'pc1', iface: 'eth0' }, b: { device: 'sw', iface: 'p1' } },
        { a: { device: 'pc2', iface: 'eth0' }, b: { device: 'sw', iface: 'p2' } },
      ],
    },
    layout: { pc1: { x: 0, y: 0 }, pc2: { x: 200, y: 0 }, sw: { x: 100, y: 100 } },
    lockedSlots: [{ device: 'pc1', iface: 'eth0', field: 'ip' }],
    hand: [
      { id: 'ip-ok', kind: 'ip', value: '192.168.1.20' },
      { id: 'ip-ng', kind: 'ip', value: '192.168.2.20' },
      { id: 'mask24', kind: 'mask', value: M },
      { id: 'dhcp-on', kind: 'dhcp', value: 'on' },
    ],
    tools: [{ id: 'scan', tool: 'pingScan', cost: 1 }],
    goals: [{ flow: { from: 'pc1', to: '192.168.1.20', protocol: 'icmp' }, expect: 'reach' }],
    hints: [{ where: 'hint.test.where', concept: 'hint.test.concept', action: 'hint.test.action' }],
    par: 2,
    solution: {
      placements: [
        { card: 'ip-ok', slot: { device: 'pc2', iface: 'eth0', field: 'ip' } },
        { card: 'mask24', slot: { device: 'pc2', iface: 'eth0', field: 'mask' } },
      ],
      tools: [],
    },
    misconceptions: [],
    introducesTerms: ['ip'],
  };
}
