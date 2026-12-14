import type { Device, Link, SlotRef } from '../sim/types';
import type { World } from './schema';

const M = '255.255.255.0';
/** half of a /24: the next town and the apartments share 192.168.2.x, split at 128 */
const HALF = '255.255.255.128';
const link = (a: string, b: string): Link => {
  const [ad, ai] = a.split(':') as [string, string];
  const [bd, bi] = b.split(':') as [string, string];
  return { a: { device: ad, iface: ai }, b: { device: bd, iface: bi } };
};
const sw = (id: string, ports: number): Device => ({
  id,
  kind: 'switch',
  interfaces: Array.from({ length: ports }, (_, i) => ({ id: `p${i + 1}` })),
});
const slot = (device: string, field: SlotRef['field'], iface = 'eth0'): SlotRef => ({ device, iface, field });
const hint = (area: string) => ({ where: `hint.${area}.where`, concept: `hint.${area}.concept`, action: `hint.${area}.action` });

/**
 * The MVP map (chapter 1). The home LAN (192.168.1.0/24, with a tablet whose mask starts too narrow) sits
 * behind r1, which also serves the next town (192.168.2.0/25), the apartments (192.168.2.128/25) and the
 * admin room (10.0.0.0/24). r2, in the admin room's network, leads to the internet
 * with NAT but is switched off until the admin PC is reached.
 */
export const world: World = {
  network: {
    devices: [
      { id: 'home', kind: 'pc', interfaces: [{ id: 'eth0', ip: '192.168.1.10', mask: M }] },
      sw('sw1', 4),
      { id: 'pc2', kind: 'pc', interfaces: [{ id: 'eth0', mask: M }] },
      sw('sw2', 3),
      { id: 'tablet', kind: 'pc', interfaces: [{ id: 'eth0', ip: '192.168.1.40' }] },
      { id: 'printer', kind: 'pc', interfaces: [{ id: 'eth0', mask: M }] },
      {
        id: 'r1',
        kind: 'router',
        interfaces: [
          { id: 'lan', ip: '192.168.1.1', mask: M },
          { id: 'town', ip: '192.168.2.1', mask: HALF },
          { id: 'apt', ip: '192.168.2.129', mask: HALF },
          { id: 'mgmt', ip: '10.0.0.1', mask: M, gateway: '10.0.0.2' },
        ],
      },
      { id: 'pc3', kind: 'pc', interfaces: [{ id: 'eth0', ip: '192.168.2.20', mask: HALF }] },
      { id: 'pc4', kind: 'pc', interfaces: [{ id: 'eth0', mask: HALF, gateway: '192.168.2.129' }] },
      sw('sw3', 3),
      { id: 'admin', kind: 'pc', interfaces: [{ id: 'eth0', mask: M, gateway: '10.0.0.1' }] },
      {
        id: 'r2',
        kind: 'router',
        interfaces: [
          { id: 'in', ip: '10.0.0.2', mask: M },
          { id: 'wan', ip: '203.0.113.2', mask: M, gateway: '203.0.113.1' },
        ],
        routes: [
          { dest: '192.168.1.0', mask: M, via: '10.0.0.1' },
          { dest: '192.168.2.0', mask: M, via: '10.0.0.1' },
        ],
        nat: { inside: ['in'], outside: 'wan' },
      },
      {
        id: 'internet',
        kind: 'internet',
        interfaces: [
          { id: 'isp', ip: '203.0.113.1', mask: M },
          { id: 'dc', ip: '198.51.100.1', mask: M },
          { id: 'oz', ip: '192.0.2.1', mask: M },
        ],
      },
      sw('sw4', 3),
      {
        id: 'dns',
        kind: 'server',
        interfaces: [{ id: 'eth0', ip: '198.51.100.53', mask: M, gateway: '198.51.100.1' }],
        services: [{ protocol: 'dns', port: 53 }],
        dnsRecords: { 'shop.example': '198.51.100.80', 'center.example': '192.0.2.10' },
      },
      { id: 'shop', kind: 'server', hostname: 'shop.example', interfaces: [{ id: 'eth0', ip: '198.51.100.80', mask: M, gateway: '198.51.100.1' }] },
      { id: 'oz', kind: 'server', hostname: 'center.example', interfaces: [{ id: 'eth0', ip: '192.0.2.10', mask: M, gateway: '192.0.2.1' }] },
    ],
    links: [
      link('home:eth0', 'sw1:p1'),
      link('pc2:eth0', 'sw1:p2'),
      link('r1:lan', 'sw1:p3'),
      link('sw1:p4', 'sw2:p1'),
      link('printer:eth0', 'sw2:p2'),
      link('tablet:eth0', 'sw2:p3'),
      link('r1:town', 'pc3:eth0'),
      link('r1:apt', 'pc4:eth0'),
      link('r1:mgmt', 'sw3:p1'),
      link('admin:eth0', 'sw3:p2'),
      link('r2:in', 'sw3:p3'),
      link('r2:wan', 'internet:isp'),
      link('internet:dc', 'sw4:p1'),
      link('dns:eth0', 'sw4:p2'),
      link('shop:eth0', 'sw4:p3'),
      link('internet:oz', 'oz:eth0'),
    ],
  },
  layout: {
    home: { x: 0, y: 260 },
    sw1: { x: 240, y: 260 },
    pc2: { x: 240, y: 470 },
    sw2: { x: 0, y: 470 },
    printer: { x: 0, y: 680 },
    tablet: { x: -260, y: 470 },
    r1: { x: 520, y: 260 },
    pc3: { x: 520, y: 640 },
    pc4: { x: 300, y: 900 },
    sw3: { x: 800, y: 260 },
    admin: { x: 800, y: 600 },
    r2: { x: 1080, y: 260 },
    internet: { x: 1360, y: 260 },
    sw4: { x: 1360, y: 20 },
    dns: { x: 1100, y: 20 },
    shop: { x: 1620, y: 20 },
    oz: { x: 1620, y: 360 },
  },
  areas: [
    { id: 'home', name: 'area.home', devices: ['home', 'sw1', 'pc2', 'r1'], target: 'pc2', hint: hint('home') },
    { id: 'back', name: 'area.back', devices: ['sw2', 'printer'], target: 'printer', hint: hint('back') },
    { id: 'study', name: 'area.study', devices: ['tablet'], target: 'tablet', hint: hint('study') },
    { id: 'town', name: 'area.town', devices: ['pc3'], target: 'pc3', requires: 'gateway', hint: hint('town') },
    { id: 'apartment', name: 'area.apartment', devices: ['pc4'], target: 'pc4', requires: 'gateway', hint: hint('apartment') },
    { id: 'admin', name: 'area.admin', devices: ['sw3', 'admin'], target: 'admin', requires: 'gateway', hint: hint('admin') },
    { id: 'net', name: 'area.net', devices: ['r2', 'internet', 'sw4', 'dns'], target: 'internet', requires: 'gateway', hint: hint('net') },
    { id: 'names', name: 'area.names', devices: ['shop'], target: 'shop', requires: 'dns', hint: hint('names') },
    { id: 'oz', name: 'area.oz', devices: ['oz'], target: 'oz', requires: 'dns', hint: hint('oz') },
  ],
  origin: 'home',
  offline: ['r2'],
  inputs: [
    { slot: slot('home', 'gateway'), initial: [192, 168, null, null], editable: [2, 3] },
    { slot: slot('home', 'dns'), initial: [198, 51, null, null], editable: [2, 3] },
    { slot: slot('pc2', 'ip'), initial: [192, 168, null, null], editable: [2, 3] },
    { slot: slot('printer', 'ip'), initial: [192, 168, 3, 30], editable: [2, 3] },
    { slot: slot('tablet', 'mask'), initial: [255, 255, 255, 240], editable: [3] },
    { slot: slot('pc3', 'gateway'), initial: [192, 168, 2, null], editable: [3] },
    { slot: slot('pc4', 'ip'), initial: [192, 168, 2, null], editable: [3] },
    { slot: slot('admin', 'ip'), initial: [10, 0, 0, null], editable: [3] },
  ],
  gimmicks: [{ when: 'admin', effect: { kind: 'powerOn', devices: ['r2'] } }],
  rewards: [
    { weapon: 'gateway', after: ['pc2', 'printer'] },
    { weapon: 'dns', after: ['internet'] },
  ],
  goal: 'oz',
  solution: [
    { input: { slot: slot('pc2', 'ip'), octets: [192, 168, 1, 20] } },
    { input: { slot: slot('printer', 'ip'), octets: [192, 168, 1, 30] } },
    { input: { slot: slot('tablet', 'mask'), octets: [255, 255, 255, 0] } },
    { input: { slot: slot('home', 'gateway'), octets: [192, 168, 1, 1] } },
    { input: { slot: slot('pc3', 'gateway'), octets: [192, 168, 2, 1] } },
    { input: { slot: slot('pc4', 'ip'), octets: [192, 168, 2, 130] } },
    { input: { slot: slot('admin', 'ip'), octets: [10, 0, 0, 10] } },
    { input: { slot: slot('home', 'dns'), octets: [198, 51, 100, 53] } },
  ],
  misconceptions: [
    { area: 'home', inputs: [{ slot: slot('pc2', 'ip'), octets: [192, 168, 2, 20] }] },
    { area: 'back', inputs: [{ slot: slot('printer', 'ip'), octets: [192, 168, 1, 10] }] },
    { area: 'study', inputs: [{ slot: slot('tablet', 'mask'), octets: [255, 255, 255, 240] }] },
    { area: 'apartment', inputs: [{ slot: slot('pc4', 'ip'), octets: [192, 168, 2, 30] }] },
    { area: 'town', inputs: [{ slot: slot('pc3', 'gateway'), octets: [192, 168, 2, 20] }] },
    { area: 'admin', inputs: [{ slot: slot('admin', 'ip'), octets: [10, 0, 0, 1] }] },
    { area: 'names', inputs: [{ slot: slot('home', 'dns'), octets: [198, 51, 100, 80] }] },
  ],
};
