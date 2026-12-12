import { resolveDhcp } from './dhcp';
import { parseIPv4 } from './ip';
import { computeSegments, ifaceKey } from './segments';
import type { Network } from './types';

/** IPs of other hosts reachable on the same L2 segments as `from` (after DHCP), sorted numerically. */
export function pingScan(input: Network, from: string): string[] {
  const net = resolveDhcp(input).network;
  const segments = computeSegments(net);
  const me = net.devices.find((d) => d.id === from);
  if (!me) return [];
  const mySegments = new Set(me.interfaces.map((i) => segments.get(ifaceKey(me.id, i.id))));
  const found = new Set<string>();
  for (const d of net.devices) {
    if (d.id === from || d.kind === 'switch') continue;
    for (const i of d.interfaces) {
      if (i.ip && parseIPv4(i.ip) !== null && mySegments.has(segments.get(ifaceKey(d.id, i.id)))) found.add(i.ip);
    }
  }
  return [...found].sort((a, b) => (parseIPv4(a) ?? 0) - (parseIPv4(b) ?? 0));
}

/**
 * Turns `attacker` into a rogue DHCP server that answers first and hands out itself as gateway and DNS.
 * The attacker forwards what it receives according to its own default gateway.
 */
export function applyFakeDhcp(
  input: Network,
  attacker: string,
  pool: { poolStart: string; poolEnd: string; mask: string },
): Network {
  const net = structuredClone(input);
  const device = net.devices.find((d) => d.id === attacker);
  const iface = device?.interfaces[0];
  if (!device || !iface?.ip) return net;
  device.dhcpServer = { iface: iface.id, ...pool, gateway: iface.ip, dns: iface.ip, fast: true };
  device.forwarding = true;
  return net;
}
