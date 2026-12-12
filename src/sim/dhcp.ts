import { formatIPv4, parseIPv4 } from './ip';
import { computeSegments, ifaceKey } from './segments';
import type { Device, Interface, Network } from './types';

export interface Lease {
  /** ifaceKey of the client interface */
  iface: string;
  /** device id of the DHCP server that answered */
  server: string;
  ip: string;
}

/**
 * Assigns addresses to interfaces with `dhcp: true` from a DHCP server in the same L2 segment.
 * A `fast` server answers first (rogue DHCP); otherwise the first server in device order wins.
 * Clients that get no lease (no server, or pool exhausted) end up with no address.
 */
export function resolveDhcp(net: Network): { network: Network; leases: Lease[] } {
  const network = structuredClone(net);
  const segments = computeSegments(network);
  const leases: Lease[] = [];

  const servers = network.devices
    .filter((d): d is Device & { dhcpServer: NonNullable<Device['dhcpServer']> } => d.dhcpServer !== undefined)
    .map((d, order) => ({ device: d, order, segment: segments.get(ifaceKey(d.id, d.dhcpServer.iface)) }))
    .sort((a, b) => Number(b.device.dhcpServer.fast ?? false) - Number(a.device.dhcpServer.fast ?? false) || a.order - b.order);

  const usedInSegment = (segment: string | undefined): Set<string> => {
    const used = new Set<string>();
    for (const d of network.devices) for (const i of d.interfaces) {
      if (i.ip && !i.dhcp && segments.get(ifaceKey(d.id, i.id)) === segment) used.add(i.ip);
    }
    return used;
  };
  const used = new Map<string, Set<string>>();

  for (const d of network.devices) {
    for (const iface of d.interfaces) {
      if (!iface.dhcp) continue;
      const segment = segments.get(ifaceKey(d.id, iface.id));
      const server = servers.find((s) => s.segment === segment);
      clearAddress(iface);
      if (!server || segment === undefined) continue;
      let taken = used.get(segment);
      if (!taken) {
        taken = usedInSegment(segment);
        used.set(segment, taken);
      }
      const cfg = server.device.dhcpServer;
      const ip = nextFree(cfg.poolStart, cfg.poolEnd, taken);
      if (ip === null) continue;
      taken.add(ip);
      iface.ip = ip;
      iface.mask = cfg.mask;
      iface.gateway = cfg.gateway;
      if (cfg.dns !== undefined) iface.dns = cfg.dns;
      leases.push({ iface: ifaceKey(d.id, iface.id), server: server.device.id, ip });
    }
  }
  return { network, leases };
}

function clearAddress(iface: Interface) {
  delete iface.ip;
  delete iface.mask;
  delete iface.gateway;
  delete iface.dns;
}

function nextFree(start: string, end: string, taken: Set<string>): string | null {
  const s = parseIPv4(start);
  const e = parseIPv4(end);
  if (s === null || e === null) return null;
  for (let n = s; n <= e; n++) {
    const ip = formatIPv4(n);
    if (!taken.has(ip)) return ip;
  }
  return null;
}
