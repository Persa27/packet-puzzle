import type { Level } from '../schema';

const M = '255.255.255.0';
const pc2Ip = { device: 'pc2', iface: 'eth0', field: 'ip' } as const;

/** Sample (fix it): pc2's address is filled in, but one number is wrong. */
export const ch1_02: Level = {
  id: 'ch1-02',
  chapter: 1,
  mode: 'defense',
  title: 'level.ch1-02.title',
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
  layout: { pc1: { x: 120, y: 200 }, sw: { x: 320, y: 200 }, pc2: { x: 520, y: 200 } },
  inputs: [{ slot: pc2Ip, initial: [192, 168, 2, 20], editable: [2, 3] }],
  tools: [],
  goals: [{ flow: { from: 'pc1', to: 'pc2', protocol: 'icmp' }, expect: 'reach' }],
  hints: [{ where: 'hint.ch1-02.where', concept: 'hint.ch1-02.concept', action: 'hint.ch1-02.action' }],
  par: 1,
  solution: { inputs: [{ slot: pc2Ip, octets: [192, 168, 1, 20] }], tools: [] },
  misconceptions: [
    // Changing the last number instead of the wrong one.
    { inputs: [{ slot: pc2Ip, octets: [192, 168, 2, 10] }], tools: [] },
    // The same address as pc1.
    { inputs: [{ slot: pc2Ip, octets: [192, 168, 1, 10] }], tools: [] },
  ],
  introducesTerms: [],
};
