import { describe, it, expect } from 'vitest';
import { selectRoute } from '../../src/sim/route';
import type { Device } from '../../src/sim/types';
import { pc, router } from '../helpers/net';

const host = pc('pc1', { ip: '192.168.1.10', mask: '255.255.255.0', gateway: '192.168.1.1' });

describe('selectRoute', () => {
  it('prefers connected subnet over default route', () => {
    expect(selectRoute(host, '192.168.1.20')).toEqual({ ok: true, iface: 'eth0', nextHop: null });
  });

  it('uses default gateway for other subnets', () => {
    expect(selectRoute(host, '8.8.8.8')).toEqual({ ok: true, iface: 'eth0', nextHop: '192.168.1.1' });
  });

  it('longest prefix wins over default', () => {
    const r = router('r1', [
      { id: 'a', ip: '192.168.1.1', mask: '255.255.255.0', gateway: '192.168.1.254' },
      { id: 'b', ip: '172.16.0.1', mask: '255.255.255.0' },
    ], { routes: [{ dest: '10.0.0.0', mask: '255.0.0.0', via: '172.16.0.2' }] });
    expect(selectRoute(r, '10.1.2.3')).toEqual({ ok: true, iface: 'b', nextHop: '172.16.0.2' });
    expect(selectRoute(r, '8.8.8.8')).toEqual({ ok: true, iface: 'a', nextHop: '192.168.1.254' });
  });

  it('lower metric wins on equal prefix', () => {
    const twoNics: Device = {
      id: 'pc1',
      kind: 'pc',
      interfaces: [
        { id: 'wifi', ip: '192.168.1.20', mask: '255.255.255.0', gateway: '192.168.1.1', metric: 50 },
        { id: 'eth', ip: '192.168.1.10', mask: '255.255.255.0', gateway: '192.168.1.1', metric: 10 },
      ],
    };
    expect(selectRoute(twoNics, '192.168.1.30')).toEqual({ ok: true, iface: 'eth', nextHop: null });
    expect(selectRoute(twoNics, '8.8.8.8')).toEqual({ ok: true, iface: 'eth', nextHop: '192.168.1.1' });
  });

  it('returns GATEWAY_IS_SELF when gateway equals own ip', () => {
    const d = pc('pc1', { ip: '192.168.1.10', mask: '255.255.255.0', gateway: '192.168.1.10' });
    expect(selectRoute(d, '8.8.8.8')).toEqual({
      ok: false,
      reason: 'GATEWAY_IS_SELF',
      slot: { device: 'pc1', iface: 'eth0', field: 'gateway' },
    });
  });

  it('returns GATEWAY_NOT_IN_SUBNET', () => {
    const d = pc('pc1', { ip: '192.168.1.10', mask: '255.255.255.0', gateway: '203.0.113.2' });
    expect(selectRoute(d, '8.8.8.8')).toEqual({
      ok: false,
      reason: 'GATEWAY_NOT_IN_SUBNET',
      slot: { device: 'pc1', iface: 'eth0', field: 'gateway' },
    });
  });

  it('returns NO_GATEWAY with gateway slot', () => {
    const d = pc('pc1', { ip: '192.168.1.10', mask: '255.255.255.0' });
    expect(selectRoute(d, '8.8.8.8')).toEqual({
      ok: false,
      reason: 'NO_GATEWAY',
      slot: { device: 'pc1', iface: 'eth0', field: 'gateway' },
    });
  });
});
