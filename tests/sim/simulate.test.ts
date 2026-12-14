import { describe, it, expect } from 'vitest';
import { simulate } from '../../src/sim';
import type { Device, Network } from '../../src/sim/types';
import { pc, sw, router, link } from '../helpers/net';

const M = '255.255.255.0';

function lan(...hosts: Device[]): Network {
  return {
    devices: [...hosts, sw('sw', hosts.length)],
    links: hosts.map((h, i) => link(`${h.id}:${h.interfaces[0]!.id}`, `sw:p${i + 1}`)),
  };
}

function twoLans(): Network {
  return {
    devices: [
      pc('pc1', { ip: '192.168.1.10', mask: M, gateway: '192.168.1.1' }),
      pc('pc2', { ip: '192.168.2.20', mask: M, gateway: '192.168.2.1' }),
      sw('sw1', 2),
      sw('sw2', 2),
      router('r1', [
        { id: 'lan1', ip: '192.168.1.1', mask: M },
        { id: 'lan2', ip: '192.168.2.1', mask: M },
      ]),
    ],
    links: [link('pc1:eth0', 'sw1:p1'), link('r1:lan1', 'sw1:p2'), link('pc2:eth0', 'sw2:p1'), link('r1:lan2', 'sw2:p2')],
  };
}

const ping = (to: string) => ({ from: 'pc1', to, protocol: 'icmp' as const });
const requestDevices = (r: ReturnType<typeof simulate>) =>
  r.trace.filter((h) => h.direction === 'request').map((h) => h.device);

describe('simulate (forward path)', () => {
  it('delivers between two PCs on one switch', () => {
    const r = simulate(lan(pc('pc1', { ip: '192.168.1.10', mask: M }), pc('pc2', { ip: '192.168.1.20', mask: M })), ping('192.168.1.20'));
    expect(r.ok).toBe(true);
    expect(r.failure).toBeUndefined();
    const delivered = r.trace.find((h) => h.direction === 'request' && h.event === 'deliver');
    expect(delivered).toMatchObject({ device: 'pc2', src: '192.168.1.10', dst: '192.168.1.20' });
  });

  it('fails NO_IP with ip slot', () => {
    const r = simulate(lan(pc('pc1', {}), pc('pc2', { ip: '192.168.1.20', mask: M })), ping('192.168.1.20'));
    expect(r.ok).toBe(false);
    expect(r.failure).toEqual({
      at: 'pc1', layer: 'L3', reason: 'NO_IP', direction: 'request',
      slot: { device: 'pc1', iface: 'eth0', field: 'ip' },
    });
  });

  it('fails INVALID_IP for 192.168.1.256', () => {
    const r = simulate(lan(pc('pc1', { ip: '192.168.1.256', mask: M })), ping('192.168.1.20'));
    expect(r.failure).toMatchObject({ reason: 'INVALID_IP', slot: { field: 'ip' } });
  });

  it('fails INVALID_MASK for 255.0.255.0', () => {
    const r = simulate(lan(pc('pc1', { ip: '192.168.1.10', mask: '255.0.255.0' })), ping('192.168.1.20'));
    expect(r.failure).toMatchObject({ reason: 'INVALID_MASK', slot: { field: 'mask' } });
  });

  it('fails UNKNOWN_DESTINATION for a non-IP destination', () => {
    const r = simulate(lan(pc('pc1', { ip: '192.168.1.10', mask: M })), ping('server.example'));
    expect(r.failure).toMatchObject({ reason: 'UNKNOWN_DESTINATION', layer: 'L7' });
  });

  it('fails NO_GATEWAY when destination is in another subnet', () => {
    const r = simulate(lan(pc('pc1', { ip: '192.168.1.10', mask: M })), ping('192.168.2.20'));
    expect(r.failure).toMatchObject({ reason: 'NO_GATEWAY', at: 'pc1', layer: 'L3', slot: { device: 'pc1', field: 'gateway' } });
  });

  it('fails HOST_UNREACHABLE at L2 when gateway is absent from segment', () => {
    const r = simulate(lan(pc('pc1', { ip: '192.168.1.10', mask: M, gateway: '192.168.1.1' })), ping('8.8.8.8'));
    expect(r.failure).toMatchObject({ reason: 'HOST_UNREACHABLE', layer: 'L2', at: 'pc1', slot: { device: 'pc1', field: 'gateway' } });
  });

  it('fails HOST_UNREACHABLE when the destination host is missing', () => {
    const r = simulate(lan(pc('pc1', { ip: '192.168.1.10', mask: M })), ping('192.168.1.99'));
    expect(r.failure).toMatchObject({ reason: 'HOST_UNREACHABLE', layer: 'L2' });
    expect(r.failure?.slot).toBeUndefined();
  });

  it('fails IP_CONFLICT when two hosts share the next-hop IP', () => {
    const r = simulate(
      lan(pc('pc1', { ip: '192.168.1.10', mask: M }), pc('pc2', { ip: '192.168.1.20', mask: M }), pc('pc3', { ip: '192.168.1.20', mask: M })),
      ping('192.168.1.20'),
    );
    expect(r.failure).toMatchObject({ reason: 'IP_CONFLICT', layer: 'L3' });
  });

  it('forwards through a router between two LANs', () => {
    const r = simulate(twoLans(), ping('192.168.2.20'));
    expect(r.ok).toBe(true);
    expect(requestDevices(r)).toEqual(['pc1', 'r1', 'pc2']);
    expect(r.trace[1]).toMatchObject({ device: 'r1', inIface: 'lan1', outIface: 'lan2' });
  });

  it('fails TTL_EXCEEDED on a routing loop', () => {
    const net: Network = {
      devices: [
        pc('pc1', { ip: '192.168.1.10', mask: M, gateway: '192.168.1.1' }),
        router('r1', [{ id: 'lan', ip: '192.168.1.1', mask: M }, { id: 'x', ip: '10.0.0.1', mask: '255.255.255.252', gateway: '10.0.0.2' }]),
        router('r2', [{ id: 'x', ip: '10.0.0.2', mask: '255.255.255.252', gateway: '10.0.0.1' }]),
      ],
      links: [link('pc1:eth0', 'r1:lan'), link('r1:x', 'r2:x')],
    };
    const r = simulate(net, ping('8.8.8.8'));
    expect(r.failure).toMatchObject({ reason: 'TTL_EXCEEDED', layer: 'L3' });
  });

  it('fails PORT_CLOSED when http is not served', () => {
    const r = simulate(lan(pc('pc1', { ip: '192.168.1.10', mask: M }), pc('pc2', { ip: '192.168.1.20', mask: M })), {
      from: 'pc1', to: '192.168.1.20', protocol: 'http',
    });
    expect(r.failure).toMatchObject({ reason: 'PORT_CLOSED', layer: 'L4', at: 'pc2' });
  });

  it('reaches an http service on its default port', () => {
    const r = simulate(
      lan(pc('pc1', { ip: '192.168.1.10', mask: M }), pc('pc2', { ip: '192.168.1.20', mask: M }, { services: [{ protocol: 'http', port: 80 }] })),
      { from: 'pc1', to: '192.168.1.20', protocol: 'http' },
    );
    expect(r.ok).toBe(true);
  });

  it('uses DHCP-assigned address', () => {
    const r = simulate(
      lan(
        pc('pc1', { dhcp: true }),
        pc('dhcp', { ip: '192.168.1.1', mask: M }, {
          dhcpServer: { iface: 'eth0', poolStart: '192.168.1.100', poolEnd: '192.168.1.110', mask: M, gateway: '192.168.1.1' },
        }),
        pc('pc2', { ip: '192.168.1.20', mask: M }),
      ),
      ping('192.168.1.20'),
    );
    expect(r.ok).toBe(true);
    expect(r.trace[0]).toMatchObject({ device: 'pc1', src: '192.168.1.100' });
  });
});

describe('simulate (learner-facing failure reasons)', () => {
  it('blames the receiver mask, not a gateway, when the receiver has no mask', () => {
    const r = simulate(lan(pc('pc1', { ip: '192.168.1.10', mask: M }), pc('pc2', { ip: '192.168.1.20' })), ping('192.168.1.20'));
    expect(r.failure).toEqual({
      at: 'pc2', layer: 'L3', reason: 'INVALID_MASK', direction: 'reply',
      slot: { device: 'pc2', iface: 'eth0', field: 'mask' },
    });
  });

  it('reports IP_CONFLICT when the sender uses the destination address', () => {
    const r = simulate(lan(pc('pc1', { ip: '192.168.1.30', mask: M }), pc('server', { ip: '192.168.1.30', mask: M })), ping('192.168.1.30'));
    expect(r.ok).toBe(false);
    expect(r.failure).toMatchObject({ reason: 'IP_CONFLICT', at: 'pc1', slot: { device: 'pc1', iface: 'eth0', field: 'ip' } });
  });

  it('blames the sender gateway when it points at a non-router host', () => {
    const r = simulate(
      lan(pc('pc1', { ip: '192.168.1.10', mask: M, gateway: '192.168.1.20' }), pc('pc2', { ip: '192.168.1.20', mask: M })),
      ping('8.8.8.8'),
    );
    expect(r.failure).toMatchObject({
      reason: 'GATEWAY_NOT_ROUTER', at: 'pc2', layer: 'L3',
      slot: { device: 'pc1', iface: 'eth0', field: 'gateway' },
    });
  });
});

describe('simulate (reserved host addresses)', () => {
  it('fails when the sender uses the network address', () => {
    const r = simulate(lan(pc('pc1', { ip: '192.168.1.0', mask: M }), pc('pc2', { ip: '192.168.1.20', mask: M })), ping('192.168.1.20'));
    expect(r.failure).toMatchObject({ at: 'pc1', reason: 'RESERVED_IP', slot: { device: 'pc1', iface: 'eth0', field: 'ip' } });
  });
  it('fails when the receiver uses the broadcast address', () => {
    const r = simulate(lan(pc('pc1', { ip: '192.168.1.10', mask: M }), pc('pc2', { ip: '192.168.1.255', mask: M })), ping('192.168.1.255'));
    expect(r.ok).toBe(false);
    expect(r.failure).toMatchObject({ at: 'pc2', reason: 'RESERVED_IP', slot: { device: 'pc2', iface: 'eth0', field: 'ip' } });
  });
  it('accepts x.x.1.0 when the mask is /16', () => {
    const M16 = '255.255.0.0';
    const r = simulate(lan(pc('pc1', { ip: '192.168.1.0', mask: M16 }), pc('pc2', { ip: '192.168.1.20', mask: M16 })), ping('192.168.1.20'));
    expect(r.ok).toBe(true);
  });
});

describe('a mask too narrow for the neighbours on the same switch', () => {
  // The tablet's /28 (192.168.1.32–47) leaves out pc1 at .10, though both are on one switch.
  const net = () => lan(pc('pc1', { ip: '192.168.1.10', mask: M }), pc('tab', { ip: '192.168.1.40', mask: '255.255.255.240' }));

  it('blames the mask, not the missing gateway, when the reply cannot find its way', () => {
    const r = simulate(net(), { from: 'pc1', to: '192.168.1.40', protocol: 'icmp' });
    expect(r.ok).toBe(false);
    expect(r.failure).toMatchObject({ at: 'tab', reason: 'MASK_SPLITS_NEIGHBOR', direction: 'reply', slot: { device: 'tab', field: 'mask' } });
  });

  it('still says NO_GATEWAY when the destination really is on another network', () => {
    const r = simulate(net(), { from: 'tab', to: '192.168.9.9', protocol: 'icmp' });
    expect(r.failure?.reason).toBe('NO_GATEWAY');
  });

  it('works once the mask matches the neighbours', () => {
    const fixed = lan(pc('pc1', { ip: '192.168.1.10', mask: M }), pc('tab', { ip: '192.168.1.40', mask: M }));
    expect(simulate(fixed, { from: 'pc1', to: '192.168.1.40', protocol: 'icmp' }).ok).toBe(true);
  });
});
