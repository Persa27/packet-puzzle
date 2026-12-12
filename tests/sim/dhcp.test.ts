import { describe, it, expect } from 'vitest';
import { resolveDhcp } from '../../src/sim/dhcp';
import type { Device, Network } from '../../src/sim/types';
import { pc, sw, link } from '../helpers/net';

function server(id: string, ip: string, pool: [string, string], gateway: string, fast = false): Device {
  return pc(id, { ip, mask: '255.255.255.0' }, {
    dhcpServer: { iface: 'eth0', poolStart: pool[0], poolEnd: pool[1], mask: '255.255.255.0', gateway, dns: gateway, fast },
  });
}

function lan(devices: Device[]): Network {
  return {
    devices: [...devices, sw('sw', devices.length)],
    links: devices.map((d, i) => link(`${d.id}:eth0`, `sw:p${i + 1}`)),
  };
}

const ifaceOf = (net: Network, id: string) => net.devices.find((d) => d.id === id)!.interfaces[0]!;

describe('resolveDhcp', () => {
  it('assigns from pool skipping used addresses', () => {
    const net = lan([
      server('dhcp', '192.168.1.1', ['192.168.1.100', '192.168.1.110'], '192.168.1.1'),
      pc('fixed', { ip: '192.168.1.100', mask: '255.255.255.0' }),
      pc('c1', { dhcp: true }),
    ]);
    const { network, leases } = resolveDhcp(net);
    expect(ifaceOf(network, 'c1')).toMatchObject({ ip: '192.168.1.101', mask: '255.255.255.0', gateway: '192.168.1.1', dns: '192.168.1.1' });
    expect(leases).toEqual([{ iface: 'c1:eth0', server: 'dhcp', ip: '192.168.1.101' }]);
  });

  it('rogue fast server wins over legitimate one', () => {
    const net = lan([
      server('legit', '192.168.1.1', ['192.168.1.100', '192.168.1.110'], '192.168.1.1'),
      server('attacker', '192.168.1.66', ['192.168.1.200', '192.168.1.210'], '192.168.1.66', true),
      pc('victim', { dhcp: true }),
    ]);
    const { network, leases } = resolveDhcp(net);
    expect(leases[0]!.server).toBe('attacker');
    expect(ifaceOf(network, 'victim').gateway).toBe('192.168.1.66');
  });

  it('leaves ip undefined when pool is exhausted', () => {
    const net = lan([
      server('dhcp', '192.168.1.1', ['192.168.1.100', '192.168.1.100'], '192.168.1.1'),
      pc('c1', { dhcp: true }),
      pc('c2', { dhcp: true, ip: '10.0.0.5', mask: '255.0.0.0' }),
    ]);
    const { network } = resolveDhcp(net);
    expect(ifaceOf(network, 'c1').ip).toBe('192.168.1.100');
    expect(ifaceOf(network, 'c2').ip).toBeUndefined();
    expect(ifaceOf(network, 'c2').mask).toBeUndefined();
  });

  it('ignores servers in other segments', () => {
    const net: Network = {
      devices: [server('dhcp', '192.168.1.1', ['192.168.1.100', '192.168.1.110'], '192.168.1.1'), pc('c1', { dhcp: true })],
      links: [],
    };
    const { network, leases } = resolveDhcp(net);
    expect(leases).toEqual([]);
    expect(ifaceOf(network, 'c1').ip).toBeUndefined();
  });

  it('does not mutate input network', () => {
    const net = lan([server('dhcp', '192.168.1.1', ['192.168.1.100', '192.168.1.110'], '192.168.1.1'), pc('c1', { dhcp: true })]);
    const before = structuredClone(net);
    resolveDhcp(net);
    expect(net).toEqual(before);
  });
});
