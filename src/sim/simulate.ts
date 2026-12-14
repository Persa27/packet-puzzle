import { resolveDhcp } from './dhcp';
import { isPrivate, maskToPrefix, parseIPv4, prefixMaskBits } from './ip';
import { selectRoute } from './route';
import { computeSegments, findHostsByIp, ifaceKey } from './segments';
import type { Device, Direction, FailureCode, Flow, Hop, Layer, Network, Protocol, SimFailure, SimResult, SlotRef } from './types';

export const DEFAULT_PORTS: Record<Protocol, number> = { icmp: 0, http: 80, https: 443, ftp: 21, ssh: 22, dns: 53 };
export const MAX_HOPS = 16;

interface NatMapping {
  router: string;
  inside: string;
  remote: string;
}

interface Ctx {
  net: Network;
  segments: Map<string, string>;
  byId: Map<string, Device>;
  nat: NatMapping[];
}

type WalkResult =
  | { ok: true; trace: Hop[]; end: Device }
  | { ok: false; trace: Hop[]; failure: SimFailure };

const forwards = (d: Device) => d.forwarding ?? (d.kind === 'router' || d.kind === 'internet');

function fail(at: string, layer: Layer, reason: FailureCode, direction: Direction, slot?: SlotRef): SimFailure {
  return slot ? { at, layer, reason, direction, slot } : { at, layer, reason, direction };
}

/** Validates a host's address settings (sender, or receiver before it replies). Returns a failure, or null when usable. */
/** True for the network address (host bits all 0) and the broadcast address (all 1). /31 and /32 have neither. */
function isReservedHost(ip: string, prefix: number): boolean {
  const n = parseIPv4(ip);
  if (n === null || prefix >= 31) return false;
  const host = (n & ~prefixMaskBits(prefix)) >>> 0;
  return host === 0 || host === ~prefixMaskBits(prefix) >>> 0;
}

function checkAddress(device: Device, direction: Direction): SimFailure | null {
  const configured = device.interfaces.filter((i) => i.ip !== undefined || i.mask !== undefined);
  for (const i of configured) {
    const slot = (field: SlotRef['field']): SlotRef => ({ device: device.id, iface: i.id, field });
    if (i.ip === undefined || i.ip === '') return fail(device.id, 'L3', 'NO_IP', direction, slot('ip'));
    if (parseIPv4(i.ip) === null) return fail(device.id, 'L3', 'INVALID_IP', direction, slot('ip'));
    const prefix = i.mask === undefined ? null : maskToPrefix(i.mask);
    if (prefix === null) return fail(device.id, 'L3', 'INVALID_MASK', direction, slot('mask'));
    if (isReservedHost(i.ip, prefix)) return fail(device.id, 'L3', 'RESERVED_IP', direction, slot('ip'));
  }
  if (configured.length === 0) {
    const first = device.interfaces[0];
    return fail(device.id, 'L3', 'NO_IP', direction, first ? { device: device.id, iface: first.id, field: 'ip' } : undefined);
  }
  return null;
}

/** Moves a packet hop by hop from `start` until it is delivered to `dst` or dropped. */
function walk(ctx: Ctx, start: Device, src: string, dst: string, direction: Direction): WalkResult {
  // src and dst are rewritten in place by NAT as the packet moves.
  const trace: Hop[] = [];
  let cur = start;
  let inIface: string | undefined;
  const stop = (layer: Layer, reason: FailureCode, slot?: SlotRef): WalkResult => {
    trace.push({ device: cur.id, ...(inIface ? { inIface } : {}), src, dst, direction });
    return { ok: false, trace, failure: fail(cur.id, layer, reason, direction, slot) };
  };

  let event: Hop['event'];
  // Set when the previous hop forwarded to its default gateway, so a wrong gateway can be blamed.
  let gatewaySlot: SlotRef | undefined;
  for (let hops = 0; ; hops++) {
    // Sending to your own address while another host also holds it is an address conflict.
    const ownIface = cur === start && hops === 0 ? cur.interfaces.find((i) => i.ip === dst) : undefined;
    if (ownIface) {
      const segment = ctx.segments.get(ifaceKey(cur.id, ownIface.id)) ?? '';
      const others = findHostsByIp(ctx.net, ctx.segments, segment, dst).filter((h) => h.device !== cur.id);
      if (others.length > 0) return stop('L3', 'IP_CONFLICT', { device: cur.id, iface: ownIface.id, field: 'ip' });
    }
    // Inbound NAT: a packet addressed to the router's outside address is translated back, or dropped.
    const outside = cur.nat ? cur.interfaces.find((i) => i.id === cur.nat?.outside) : undefined;
    if (cur.nat && outside?.ip === dst && inIface === outside.id) {
      const mapping = ctx.nat.find((m) => m.router === cur.id && m.remote === src);
      if (!mapping) return stop('L3', 'NAT_NO_MAPPING');
      dst = mapping.inside;
      event = 'nat';
    }
    if (cur.interfaces.some((i) => i.ip === dst)) {
      trace.push({ device: cur.id, ...(inIface ? { inIface } : {}), src, dst, direction, event: 'deliver' });
      return { ok: true, trace, end: cur };
    }
    if (cur !== start && !forwards(cur)) {
      return gatewaySlot ? stop('L3', 'GATEWAY_NOT_ROUTER', gatewaySlot) : stop('L3', 'HOST_UNREACHABLE');
    }
    if (hops >= MAX_HOPS) return stop('L3', 'TTL_EXCEEDED');
    if (cur.kind === 'internet' && (isPrivate(src) || isPrivate(dst))) return stop('L3', 'PRIVATE_IP_ON_INTERNET');

    const route = selectRoute(cur, dst);
    if (!route.ok && route.reason === 'NO_GATEWAY') {
      // With no gateway the packet goes nowhere either way, but when the destination sits on this very
      // switch the real fault is a mask too narrow to see it as a neighbour.
      const near = cur.interfaces.find((i) => {
        const segment = ctx.segments.get(ifaceKey(cur.id, i.id));
        return segment !== undefined && findHostsByIp(ctx.net, ctx.segments, segment, dst).some((h) => h.device !== cur.id);
      });
      if (near) return stop('L3', 'MASK_SPLITS_NEIGHBOR', { device: cur.id, iface: near.id, field: 'mask' });
    }
    if (!route.ok) return stop('L3', route.reason, route.slot);

    const nextHopIp = route.nextHop ?? dst;
    const segment = ctx.segments.get(ifaceKey(cur.id, route.iface)) ?? '';
    const hosts = findHostsByIp(ctx.net, ctx.segments, segment, nextHopIp).filter((h) => h.device !== cur.id);
    const outIface = cur.interfaces.find((i) => i.id === route.iface);
    const viaGateway: SlotRef | undefined =
      route.nextHop !== null && outIface?.gateway === route.nextHop
        ? { device: cur.id, iface: route.iface, field: 'gateway' }
        : undefined;
    if (hosts.length === 0) return stop('L2', 'HOST_UNREACHABLE', viaGateway);
    if (hosts.length > 1) return stop('L3', 'IP_CONFLICT');

    // Outbound NAT: inside → outside rewrites the source to the outside address.
    if (cur.nat && inIface !== undefined && cur.nat.inside.includes(inIface) && route.iface === cur.nat.outside && outside?.ip) {
      ctx.nat.push({ router: cur.id, inside: src, remote: dst });
      src = outside.ip;
      event = 'nat';
    }
    trace.push({ device: cur.id, ...(inIface ? { inIface } : {}), outIface: route.iface, src, dst, direction, ...(event ? { event } : {}) });
    event = undefined;
    gatewaySlot = viaGateway;
    const next = hosts[0]!;
    cur = ctx.byId.get(next.device)!;
    inIface = next.iface;
  }
}

function sourceIp(device: Device, dst: string): string {
  const route = selectRoute(device, dst);
  const iface = route.ok
    ? device.interfaces.find((i) => i.id === route.iface)
    : device.interfaces.find((i) => i.ip !== undefined && parseIPv4(i.ip) !== null);
  return iface?.ip ?? '';
}

/** Judges one flow: DHCP, source checks, hop-by-hop forwarding and the service at the destination. */
export function simulate(input: Network, flow: Flow): SimResult {
  const net = resolveDhcp(input).network;
  const ctx: Ctx = { net, segments: computeSegments(net), byId: new Map(net.devices.map((d) => [d.id, d])), nat: [] };
  const origin = ctx.byId.get(flow.from);
  if (!origin) return { ok: false, trace: [], failure: fail(flow.from, 'L3', 'NO_IP', 'request') };

  const sourceFailure = checkAddress(origin, 'request');
  if (sourceFailure) return { ok: false, trace: [], failure: sourceFailure };
  if (parseIPv4(flow.to) === null) {
    return { ok: false, trace: [], failure: fail(origin.id, 'L7', 'UNKNOWN_DESTINATION', 'request') };
  }

  const request = walk(ctx, origin, sourceIp(origin, flow.to), flow.to, 'request');
  if (!request.ok) return { ok: false, trace: request.trace, failure: request.failure };

  if (flow.protocol !== 'icmp') {
    const port = flow.port ?? DEFAULT_PORTS[flow.protocol];
    const served = (request.end.services ?? []).some((s) => s.protocol === flow.protocol && s.port === port);
    if (!served) return { ok: false, trace: request.trace, failure: fail(request.end.id, 'L4', 'PORT_CLOSED', 'request') };
  }
  // The receiver must have usable settings before it can reply.
  const receiverFailure = checkAddress(request.end, 'reply');
  if (receiverFailure) return { ok: false, trace: request.trace, failure: receiverFailure };
  // The reply goes from the destination back to the source address it saw (after NAT).
  const seenSource = request.trace.at(-1)?.src ?? '';
  const reply = walk(ctx, request.end, flow.to, seenSource, 'reply');
  const trace = [...request.trace, ...reply.trace];
  return reply.ok ? { ok: true, trace } : { ok: false, trace, failure: reply.failure };
}
