import { describe, it, expect } from 'vitest';
import { computeSegments, findHostsByIp } from '../../src/sim/segments';
import type { Network } from '../../src/sim/types';
import { pc, sw, router, link } from '../helpers/net';

const net: Network = {
  devices: [
    pc('pc1', { ip: '192.168.1.10', mask: '255.255.255.0' }),
    pc('pc2', { ip: '192.168.1.20', mask: '255.255.255.0' }),
    pc('pc3', { ip: '192.168.1.30', mask: '255.255.255.0' }),
    sw('sw', 3),
    router('r1', [
      { id: 'lan', ip: '192.168.1.1', mask: '255.255.255.0' },
      { id: 'wan', ip: '10.0.0.1', mask: '255.0.0.0' },
    ]),
  ],
  links: [link('pc1:eth0', 'sw:p1'), link('pc2:eth0', 'sw:p2'), link('r1:lan', 'sw:p3')],
};

describe('computeSegments', () => {
  const s = computeSegments(net);
  it('joins hosts connected through a switch', () => {
    expect(s.get('pc1:eth0')).toBe(s.get('pc2:eth0'));
    expect(s.get('r1:lan')).toBe(s.get('pc1:eth0'));
  });
  it('keeps an unlinked interface in its own segment', () => {
    expect(s.get('pc3:eth0')).toBeDefined();
    expect(s.get('pc3:eth0')).not.toBe(s.get('pc1:eth0'));
  });
  it('keeps router interfaces in separate segments', () => {
    expect(s.get('r1:lan')).not.toBe(s.get('r1:wan'));
  });
});

describe('findHostsByIp', () => {
  const s = computeSegments(net);
  it('finds the interface holding an ip within a segment', () => {
    expect(findHostsByIp(net, s, s.get('pc1:eth0')!, '192.168.1.20')).toEqual([{ device: 'pc2', iface: 'eth0' }]);
  });
  it('does not find hosts in other segments', () => {
    expect(findHostsByIp(net, s, s.get('pc1:eth0')!, '192.168.1.30')).toEqual([]);
  });
});
