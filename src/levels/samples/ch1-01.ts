import type { Level } from '../schema';

const M = '255.255.255.0';
const pc2Ip = { device: 'pc2', iface: 'eth0', field: 'ip' } as const;
const pc2Mask = { device: 'pc2', iface: 'eth0', field: 'mask' } as const;

/** Sample: put pc2 in the same network as pc1. */
export const ch1_01: Level = {
  id: 'ch1-01',
  chapter: 1,
  mode: 'defense',
  title: 'level.ch1-01.title',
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
  layout: { pc1: { x: 120, y: 200 }, sw: { x: 320, y: 200 }, pc2: { x: 520, y: 200 } },
  lockedSlots: [
    { device: 'pc1', iface: 'eth0', field: 'ip' },
    { device: 'pc1', iface: 'eth0', field: 'mask' },
  ],
  hand: [
    { id: 'ip-1-20', kind: 'ip', value: '192.168.1.20' },
    { id: 'ip-2-20', kind: 'ip', value: '192.168.2.20' },
    { id: 'mask-24', kind: 'mask', value: M },
    // With pc1 on /24, a /16 on pc2 still works both ways: accepted as an alternative solution (design.md 8.3).
    { id: 'mask-16', kind: 'mask', value: '255.255.0.0' },
  ],
  tools: [],
  goals: [{ flow: { from: 'pc1', to: '192.168.1.20', protocol: 'icmp' }, expect: 'reach' }],
  hints: [{ where: 'hint.ch1-01.where', concept: 'hint.ch1-01.concept', action: 'hint.ch1-01.action' }],
  par: 2,
  solution: {
    placements: [
      { card: 'ip-1-20', slot: pc2Ip },
      { card: 'mask-24', slot: pc2Mask },
    ],
    tools: [],
  },
  misconceptions: [
    {
      placements: [
        { card: 'ip-2-20', slot: pc2Ip },
        { card: 'mask-24', slot: pc2Mask },
      ],
      tools: [],
    },
  ],
  introducesTerms: ['ip-address', 'subnet-mask'],
};
