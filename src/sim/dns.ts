import { simulate } from './simulate';
import type { Network, SimFailure, SlotRef } from './types';

/**
 * Looks a host name up the way `from` would: ask its DNS server (which must be reachable on port 53)
 * for the name's address.
 */
export function resolveName(net: Network, from: string, name: string): { ip: string } | { failure: SimFailure } {
  const device = net.devices.find((d) => d.id === from);
  const iface = device?.interfaces.find((i) => i.dns !== undefined && i.dns !== '');
  const slot: SlotRef | undefined = device?.interfaces[0] ? { device: from, iface: (iface ?? device.interfaces[0]).id, field: 'dns' } : undefined;
  const fail = (at: string, reason: SimFailure['reason'], withSlot: boolean): { failure: SimFailure } => ({
    failure: { at, layer: 'L7', reason, direction: 'request', ...(withSlot && slot ? { slot } : {}) },
  });
  const dnsIp = iface?.dns;
  if (dnsIp === undefined) return fail(from, 'NO_DNS', true);
  const query = simulate(net, { from, to: dnsIp, protocol: 'dns' });
  // Reached, but nothing there answers DNS: the address is not a DNS server's.
  if (query.failure?.reason === 'PORT_CLOSED') return fail(from, 'NOT_DNS_SERVER', true);
  if (!query.ok) return fail(from, 'DNS_UNREACHABLE', true);
  const server = net.devices.find((d) => d.interfaces.some((i) => i.ip === dnsIp));
  const ip = server?.dnsRecords?.[name];
  if (ip === undefined) return fail(server?.id ?? from, 'NAME_NOT_FOUND', false);
  return { ip };
}
