import type { Level } from '../schema';

const M = '255.255.255.0';
const gw = { device: 'pc1', iface: 'eth0', field: 'gateway' } as const;

/** Sample: set pc1's default gateway so it can reach a server on the internet through NAT. */
export const ch2_01: Level = {
  id: 'ch2-01',
  chapter: 2,
  mode: 'defense',
  title: 'level.ch2-01.title',
  network: {
    devices: [
      { id: 'pc1', kind: 'pc', interfaces: [{ id: 'eth0', ip: '192.168.1.10', mask: M }] },
      {
        id: 'r1',
        kind: 'router',
        interfaces: [
          { id: 'lan', ip: '192.168.1.1', mask: M },
          { id: 'wan', ip: '203.0.113.2', mask: M, gateway: '203.0.113.1' },
        ],
        nat: { inside: ['lan'], outside: 'wan' },
      },
      {
        id: 'internet',
        kind: 'internet',
        interfaces: [
          { id: 'isp', ip: '203.0.113.1', mask: M },
          { id: 'dc', ip: '198.51.100.1', mask: M },
        ],
      },
      {
        id: 'server',
        kind: 'server',
        interfaces: [{ id: 'eth0', ip: '198.51.100.10', mask: M, gateway: '198.51.100.1' }],
        services: [{ protocol: 'http', port: 80 }],
      },
    ],
    links: [
      { a: { device: 'pc1', iface: 'eth0' }, b: { device: 'r1', iface: 'lan' } },
      { a: { device: 'r1', iface: 'wan' }, b: { device: 'internet', iface: 'isp' } },
      { a: { device: 'internet', iface: 'dc' }, b: { device: 'server', iface: 'eth0' } },
    ],
  },
  layout: { pc1: { x: 80, y: 200 }, r1: { x: 260, y: 200 }, internet: { x: 460, y: 200 }, server: { x: 640, y: 200 } },
  // Only pc1's gateway is typed; the server and the router are not part of the puzzle.
  inputs: [{ slot: gw, initial: [192, 168, null, null], editable: [2, 3] }],
  tools: [],
  goals: [{ flow: { from: 'pc1', to: '198.51.100.10', protocol: 'http' }, expect: 'reach' }],
  hints: [{ where: 'hint.ch2-01.where', concept: 'hint.ch2-01.concept', action: 'hint.ch2-01.action' }],
  par: 2,
  solution: { inputs: [{ slot: gw, octets: [192, 168, 1, 1] }], tools: [] },
  misconceptions: [
    // pc1 itself.
    { inputs: [{ slot: gw, octets: [192, 168, 1, 10] }], tools: [] },
    // An address in another network.
    { inputs: [{ slot: gw, octets: [192, 168, 2, 1] }], tools: [] },
  ],
  introducesTerms: ['default-gateway', 'nat'],
};
