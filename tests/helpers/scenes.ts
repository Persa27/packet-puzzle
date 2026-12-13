import type { Scene } from '../../src/game/scene';
import type { Goal, InputValue } from '../../src/levels/schema';

const M = '255.255.255.0';
const pc2Ip = { device: 'pc2', iface: 'eth0', field: 'ip' } as const;
const pc1Gw = { device: 'pc1', iface: 'eth0', field: 'gateway' } as const;

/** A small board for tests, with the flow it is about and the values that make it work. */
export interface TestScene extends Scene {
  goals: Goal[];
  solution: InputValue[];
}

/** pc1 and pc2 on one switch; pc2's address is typed (last two octets blank). */
export const ch1_01: TestScene = {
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
  goals: [{ flow: { from: 'pc1', to: 'pc2', protocol: 'icmp' }, expect: 'reach' }],
  solution: [{ slot: pc2Ip, octets: [192, 168, 1, 20] }],
};

/** The same board with pc2's address filled in, one number wrong. */
export const ch1_02: TestScene = {
  ...ch1_01,
  inputs: [{ slot: pc2Ip, initial: [192, 168, 2, 20], editable: [2, 3] }],
};

/** pc1 reaches a server on the internet through a NAT router once its gateway is typed. */
export const ch2_01: TestScene = {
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
  inputs: [{ slot: pc1Gw, initial: [192, 168, null, null], editable: [2, 3] }],
  goals: [{ flow: { from: 'pc1', to: '198.51.100.10', protocol: 'http' }, expect: 'reach' }],
  solution: [{ slot: pc1Gw, octets: [192, 168, 1, 1] }],
};
