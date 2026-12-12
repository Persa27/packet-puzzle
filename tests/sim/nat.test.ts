import { describe, it, expect } from 'vitest';
import { simulate } from '../../src/sim';
import type { Device, Network } from '../../src/sim/types';
import { pc, router, link } from '../helpers/net';

const M = '255.255.255.0';

/** pc1 — r1 (NAT) — internet — server */
function home(opts: { nat?: boolean; serverGateway?: boolean } = {}): Network {
  const { nat = true, serverGateway = true } = opts;
  const internet: Device = {
    id: 'internet',
    kind: 'internet',
    interfaces: [
      { id: 'isp', ip: '203.0.113.1', mask: M },
      { id: 'dc', ip: '198.51.100.1', mask: M },
    ],
  };
  return {
    devices: [
      pc('pc1', { ip: '192.168.1.10', mask: M, gateway: '192.168.1.1' }),
      router(
        'r1',
        [
          { id: 'lan', ip: '192.168.1.1', mask: M },
          { id: 'wan', ip: '203.0.113.2', mask: M, gateway: '203.0.113.1' },
        ],
        nat ? { nat: { inside: ['lan'], outside: 'wan' } } : {},
      ),
      internet,
      pc(
        'server',
        { ip: '198.51.100.10', mask: M, ...(serverGateway ? { gateway: '198.51.100.1' } : {}) },
        { kind: 'server', services: [{ protocol: 'http', port: 80 }] },
      ),
    ],
    links: [link('pc1:eth0', 'r1:lan'), link('r1:wan', 'internet:isp'), link('internet:dc', 'server:eth0')],
  };
}

const http = { from: 'pc1', to: '198.51.100.10', protocol: 'http' as const };

describe('NAT and the internet', () => {
  it('reaches internet server through NAT and returns', () => {
    const r = simulate(home(), http);
    expect(r.ok).toBe(true);
    expect(r.trace.some((h) => h.direction === 'request' && h.event === 'nat')).toBe(true);
    expect(r.trace.some((h) => h.direction === 'reply' && h.event === 'nat')).toBe(true);
    const lastReply = r.trace.filter((h) => h.direction === 'reply').at(-1);
    expect(lastReply).toMatchObject({ device: 'pc1', dst: '192.168.1.10', event: 'deliver' });
  });

  it('rewrites source to WAN address on the request', () => {
    const r = simulate(home(), http);
    const req = r.trace.filter((h) => h.direction === 'request');
    const natIndex = req.findIndex((h) => h.event === 'nat');
    expect(req[natIndex]).toMatchObject({ device: 'r1', src: '203.0.113.2' });
    for (const h of req.slice(natIndex)) expect(h.src).toBe('203.0.113.2');
    expect(req[0]!.src).toBe('192.168.1.10');
  });

  it('drops private source on internet without NAT', () => {
    const r = simulate(home({ nat: false }), http);
    expect(r.ok).toBe(false);
    expect(r.failure).toMatchObject({ reason: 'PRIVATE_IP_ON_INTERNET', at: 'internet', layer: 'L3', direction: 'request' });
  });

  it('blocks inbound new connection with NAT_NO_MAPPING', () => {
    const r = simulate(home(), { from: 'server', to: '203.0.113.2', protocol: 'icmp' });
    expect(r.ok).toBe(false);
    expect(r.failure).toMatchObject({ reason: 'NAT_NO_MAPPING', at: 'r1', layer: 'L3' });
  });

  it('reports reply-direction failure', () => {
    const r = simulate(home({ serverGateway: false }), http);
    expect(r.ok).toBe(false);
    expect(r.failure).toMatchObject({ reason: 'NO_GATEWAY', direction: 'reply', at: 'server' });
  });
});
