import { describe, it, expect } from 'vitest';
import { simulate, pingScan, applyFakeDhcp } from '../../src/sim';
import type { Network } from '../../src/sim/types';
import { pc, sw, router, link } from '../helpers/net';

const M = '255.255.255.0';

function cafe(): Network {
  return {
    devices: [
      pc('victim', { dhcp: true }),
      pc('attacker', { ip: '192.168.1.66', mask: M, gateway: '192.168.1.1' }),
      pc('other', { ip: '192.168.10.5', mask: M }),
      sw('sw', 3),
      router(
        'r1',
        [
          { id: 'lan', ip: '192.168.1.1', mask: M },
          { id: 'wan', ip: '203.0.113.2', mask: M, gateway: '203.0.113.1' },
        ],
        {
          nat: { inside: ['lan'], outside: 'wan' },
          dhcpServer: { iface: 'lan', poolStart: '192.168.1.100', poolEnd: '192.168.1.110', mask: M, gateway: '192.168.1.1' },
        },
      ),
      { id: 'internet', kind: 'internet', interfaces: [{ id: 'isp', ip: '203.0.113.1', mask: M }, { id: 'dc', ip: '198.51.100.1', mask: M }] },
      pc('server', { ip: '198.51.100.10', mask: M, gateway: '198.51.100.1' }, { kind: 'server' }),
    ],
    links: [
      link('victim:eth0', 'sw:p1'),
      link('attacker:eth0', 'sw:p2'),
      link('r1:lan', 'sw:p3'),
      link('r1:wan', 'internet:isp'),
      link('internet:dc', 'server:eth0'),
    ],
  };
}

describe('pingScan', () => {
  it('lists hosts in the same segment sorted, excluding itself', () => {
    expect(pingScan(cafe(), 'attacker')).toEqual(['192.168.1.1', '192.168.1.100']);
  });
  it('ignores other segments', () => {
    expect(pingScan(cafe(), 'attacker')).not.toContain('192.168.10.5');
    expect(pingScan(cafe(), 'other')).toEqual([]);
  });
});

describe('applyFakeDhcp', () => {
  it('makes victim traffic pass through the attacker', () => {
    const net = applyFakeDhcp(cafe(), 'attacker', { poolStart: '192.168.1.200', poolEnd: '192.168.1.210', mask: M });
    const r = simulate(net, { from: 'victim', to: '198.51.100.10', protocol: 'icmp' });
    expect(r.ok).toBe(true);
    expect(r.trace.filter((h) => h.direction === 'request').map((h) => h.device)).toContain('attacker');
    expect(r.trace[0]).toMatchObject({ device: 'victim', src: '192.168.1.200' });
  });
  it('without the attack, victim traffic does not pass through the attacker', () => {
    const r = simulate(cafe(), { from: 'victim', to: '198.51.100.10', protocol: 'icmp' });
    expect(r.ok).toBe(true);
    expect(r.trace.map((h) => h.device)).not.toContain('attacker');
  });
  it('does not mutate the input', () => {
    const net = cafe();
    const before = structuredClone(net);
    applyFakeDhcp(net, 'attacker', { poolStart: '192.168.1.200', poolEnd: '192.168.1.210', mask: M });
    expect(net).toEqual(before);
  });
});
