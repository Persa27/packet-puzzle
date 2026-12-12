import { inSubnet, maskToPrefix, parseIPv4 } from './ip';
import type { Device, SlotRef } from './types';

/** nextHop null = deliver directly to the destination. */
export type RouteChoice = { ok: true; iface: string; nextHop: string | null };
export type RouteError = {
  ok: false;
  reason: 'NO_GATEWAY' | 'GATEWAY_NOT_IN_SUBNET' | 'GATEWAY_IS_SELF';
  slot?: SlotRef;
};

interface Candidate {
  prefix: number;
  metric: number;
  order: number;
  iface: string;
  nextHop: string | null;
}

/** Longest prefix wins, then lower metric (default 0), then interface order. */
export function selectRoute(device: Device, dstIp: string): RouteChoice | RouteError {
  const candidates: Candidate[] = [];
  let gatewayError: RouteError | undefined;
  let firstValidIface: string | undefined;

  device.interfaces.forEach((i, order) => {
    if (!i.ip || !i.mask || parseIPv4(i.ip) === null) return;
    const prefix = maskToPrefix(i.mask);
    if (prefix === null) return;
    firstValidIface ??= i.id;
    const metric = i.metric ?? 0;
    if (inSubnet(dstIp, i.ip, i.mask)) candidates.push({ prefix, metric, order, iface: i.id, nextHop: null });
    if (i.gateway !== undefined) {
      const slot: SlotRef = { device: device.id, iface: i.id, field: 'gateway' };
      if (i.gateway === i.ip) gatewayError ??= { ok: false, reason: 'GATEWAY_IS_SELF', slot };
      else if (!inSubnet(i.gateway, i.ip, i.mask)) gatewayError ??= { ok: false, reason: 'GATEWAY_NOT_IN_SUBNET', slot };
      else candidates.push({ prefix: 0, metric, order, iface: i.id, nextHop: i.gateway });
    }
  });

  for (const r of device.routes ?? []) {
    const prefix = maskToPrefix(r.mask);
    if (prefix === null || !inSubnet(dstIp, r.dest, r.mask)) continue;
    const order = device.interfaces.findIndex(
      (i) => i.ip !== undefined && i.mask !== undefined && inSubnet(r.via, i.ip, i.mask),
    );
    const iface = device.interfaces[order];
    if (!iface) continue;
    candidates.push({ prefix, metric: r.metric ?? iface.metric ?? 0, order, iface: iface.id, nextHop: r.via });
  }

  candidates.sort((a, b) => b.prefix - a.prefix || a.metric - b.metric || a.order - b.order);
  const best = candidates[0];
  if (best) return { ok: true, iface: best.iface, nextHop: best.nextHop };
  if (gatewayError) return gatewayError;
  const slotIface = firstValidIface ?? device.interfaces[0]?.id;
  return slotIface === undefined
    ? { ok: false, reason: 'NO_GATEWAY' }
    : { ok: false, reason: 'NO_GATEWAY', slot: { device: device.id, iface: slotIface, field: 'gateway' } };
}
