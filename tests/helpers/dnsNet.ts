import type { Network } from '../../src/sim/types';
import { link, pc, router } from './net';

const M = '255.255.255.0';

/** pc1 behind a NAT router, the internet, a DNS server and shop.example. */
export function dnsNet(pcDns: string | null = '198.51.100.53'): Network {
  return {
    devices: [
      pc('pc1', { ip: '192.168.1.10', mask: M, gateway: '192.168.1.1', ...(pcDns ? { dns: pcDns } : {}) }),
      router(
        'r1',
        [
          { id: 'lan', ip: '192.168.1.1', mask: M },
          { id: 'wan', ip: '203.0.113.2', mask: M, gateway: '203.0.113.1' },
        ],
        { nat: { inside: ['lan'], outside: 'wan' } },
      ),
      {
        id: 'internet',
        kind: 'internet',
        interfaces: [
          { id: 'isp', ip: '203.0.113.1', mask: M },
          { id: 'dc', ip: '198.51.100.1', mask: M },
        ],
      },
      {
        id: 'sw',
        kind: 'switch',
        interfaces: [{ id: 'p1' }, { id: 'p2' }, { id: 'p3' }],
      },
      pc('dns', { ip: '198.51.100.53', mask: M, gateway: '198.51.100.1' }, {
        kind: 'server',
        services: [{ protocol: 'dns', port: 53 }],
        dnsRecords: { 'shop.example': '198.51.100.80' },
      }),
      pc('shop', { ip: '198.51.100.80', mask: M, gateway: '198.51.100.1' }, { kind: 'server', hostname: 'shop.example' }),
    ],
    links: [link('pc1:eth0', 'r1:lan'), link('r1:wan', 'internet:isp'), link('internet:dc', 'sw:p1'), link('dns:eth0', 'sw:p2'), link('shop:eth0', 'sw:p3')],
  };
}
