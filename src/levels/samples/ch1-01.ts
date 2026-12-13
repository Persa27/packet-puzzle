import type { Level } from '../schema';

const M = '255.255.255.0';
const pc2Ip = { device: 'pc2', iface: 'eth0', field: 'ip' } as const;

/** Sample (fill in): type the last two octets of pc2's address so it joins pc1's network. */
export const ch1_01: Level = {
  id: 'ch1-01',
  chapter: 1,
  mode: 'defense',
  title: 'level.ch1-01.title',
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
  inputs: [{ slot: pc2Ip, initial: [192, 168, null, null], editable: [2, 3] }],
  tools: [],
  goals: [{ flow: { from: 'pc1', to: 'pc2', protocol: 'icmp' }, expect: 'reach' }],
  hints: [{ where: 'hint.ch1-01.where', concept: 'hint.ch1-01.concept', action: 'hint.ch1-01.action' }],
  par: 2,
  solution: { inputs: [{ slot: pc2Ip, octets: [192, 168, 1, 20] }], tools: [] },
  misconceptions: [
    // Another network.
    { inputs: [{ slot: pc2Ip, octets: [192, 168, 2, 20] }], tools: [] },
    // The same address as pc1.
    { inputs: [{ slot: pc2Ip, octets: [192, 168, 1, 10] }], tools: [] },
    // The broadcast address.
    { inputs: [{ slot: pc2Ip, octets: [192, 168, 1, 255] }], tools: [] },
  ],
  introducesTerms: ['ip-address', 'subnet-mask'],
};
