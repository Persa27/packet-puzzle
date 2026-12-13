import type { Level } from '../../src/levels/schema';

const M = '255.255.255.0';

/** pc1 (fixed) and pc2 (ip typed in the last two octets, mask fixed) on one switch. */
export function fixtureLevel(): Level {
  return {
    id: 'test-01',
    chapter: 1,
    mode: 'defense',
    title: 'level.test01.title',
    network: {
      devices: [
        { id: 'pc1', kind: 'pc', interfaces: [{ id: 'eth0', ip: '192.168.1.10', mask: M }] },
        { id: 'pc2', kind: 'pc', interfaces: [{ id: 'eth0', mask: M }] },
        { id: 'sw', kind: 'switch', interfaces: [{ id: 'p1' }, { id: 'p2' }] },
      ],
      links: [
        { a: { device: 'pc1', iface: 'eth0' }, b: { device: 'sw', iface: 'p1' } },
        { a: { device: 'pc2', iface: 'eth0' }, b: { device: 'sw', iface: 'p2' } },
      ],
    },
    layout: { pc1: { x: 0, y: 0 }, pc2: { x: 200, y: 0 }, sw: { x: 100, y: 100 } },
    inputs: [{ slot: { device: 'pc2', iface: 'eth0', field: 'ip' }, initial: [192, 168, null, null], editable: [2, 3] }],
    tools: [{ id: 'scan', tool: 'pingScan', cost: 1 }],
    goals: [{ flow: { from: 'pc1', to: 'pc2', protocol: 'icmp' }, expect: 'reach' }],
    hints: [{ where: 'hint.test.where', concept: 'hint.test.concept', action: 'hint.test.action' }],
    par: 2,
    solution: { inputs: [{ slot: { device: 'pc2', iface: 'eth0', field: 'ip' }, octets: [192, 168, 1, 20] }], tools: [] },
    misconceptions: [],
    introducesTerms: ['ip'],
  };
}
