import type { World } from '../../src/world/schema';

const M = '255.255.255.0';

/**
 * home LAN (home, sw1, pc2, r1) — r1 leads to `next` (pc3) and `admin` (admin, plus `far`, offline until
 * admin is reached).
 */
export function fixtureWorld(): World {
  return {
    network: {
      devices: [
        { id: 'home', kind: 'pc', interfaces: [{ id: 'eth0', ip: '192.168.1.10', mask: M }] },
        { id: 'sw1', kind: 'switch', interfaces: [{ id: 'p1' }, { id: 'p2' }, { id: 'p3' }] },
        { id: 'pc2', kind: 'pc', interfaces: [{ id: 'eth0', mask: M }] },
        {
          id: 'r1',
          kind: 'router',
          interfaces: [
            { id: 'lan', ip: '192.168.1.1', mask: M },
            { id: 'lan2', ip: '192.168.2.1', mask: M },
            { id: 'mgmt', ip: '10.0.0.1', mask: M },
            { id: 'far', ip: '172.16.0.1', mask: M },
          ],
        },
        { id: 'pc3', kind: 'pc', interfaces: [{ id: 'eth0', ip: '192.168.2.20', mask: M, gateway: '192.168.2.1' }] },
        { id: 'admin', kind: 'pc', interfaces: [{ id: 'eth0', ip: '10.0.0.10', mask: M, gateway: '10.0.0.1' }] },
        { id: 'far', kind: 'server', interfaces: [{ id: 'eth0', ip: '172.16.0.10', mask: M, gateway: '172.16.0.1' }] },
      ],
      links: [
        { a: { device: 'home', iface: 'eth0' }, b: { device: 'sw1', iface: 'p1' } },
        { a: { device: 'pc2', iface: 'eth0' }, b: { device: 'sw1', iface: 'p2' } },
        { a: { device: 'r1', iface: 'lan' }, b: { device: 'sw1', iface: 'p3' } },
        { a: { device: 'r1', iface: 'lan2' }, b: { device: 'pc3', iface: 'eth0' } },
        { a: { device: 'r1', iface: 'mgmt' }, b: { device: 'admin', iface: 'eth0' } },
        { a: { device: 'r1', iface: 'far' }, b: { device: 'far', iface: 'eth0' } },
      ],
    },
    layout: {
      home: { x: 0, y: 0 },
      sw1: { x: 150, y: 0 },
      pc2: { x: 150, y: 150 },
      r1: { x: 300, y: 0 },
      pc3: { x: 450, y: 0 },
      admin: { x: 300, y: 150 },
      far: { x: 450, y: 150 },
    },
    areas: [
      { id: 'home', name: 'area.home', devices: ['home', 'sw1', 'pc2', 'r1'], target: 'pc2', hint: { where: 'w', concept: 'c', action: 'a' } },
      { id: 'next', name: 'area.next', devices: ['pc3'], target: 'pc3', requires: 'gateway', hint: { where: 'w', concept: 'c', action: 'a' } },
      { id: 'admin', name: 'area.admin', devices: ['admin', 'far'], target: 'admin', requires: 'gateway', hint: { where: 'w', concept: 'c', action: 'a' } },
    ],
    origin: 'home',
    offline: ['far'],
    inputs: [
      { slot: { device: 'home', iface: 'eth0', field: 'gateway' }, initial: [192, 168, null, null], editable: [2, 3] },
      { slot: { device: 'pc2', iface: 'eth0', field: 'ip' }, initial: [192, 168, null, null], editable: [2, 3] },
    ],
    gimmicks: [{ when: 'admin', effect: { kind: 'powerOn', devices: ['far'] } }],
    rewards: [{ weapon: 'gateway', after: ['pc2'] }],
    goal: 'far',
    solution: [
      { input: { slot: { device: 'pc2', iface: 'eth0', field: 'ip' }, octets: [192, 168, 1, 20] } },
      { input: { slot: { device: 'home', iface: 'eth0', field: 'gateway' }, octets: [192, 168, 1, 1] } },
    ],
    misconceptions: [{ area: 'home', inputs: [{ slot: { device: 'pc2', iface: 'eth0', field: 'ip' }, octets: [192, 168, 2, 20] }] }],
  };
}
