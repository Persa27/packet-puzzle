import { evaluateGoals } from '../levels/goals';
import type { Device, SimResult } from '../sim/types';
import { INCOME_DIVISOR } from './balance';
import { isOnline, simNetwork, visibleDevices } from './scene';
import type { Progress, World } from './schema';

export interface Reach {
  device: string;
  origin: string;
  ok: boolean;
  result: SimResult;
  points: number;
}

/**
 * The k-th device after the origin on the way there is worth k ("networks crossed before it + 1"):
 * n devices give n(n+1)/2. Switches never appear in the trace, so they are not counted.
 */
export function routePoints(result: SimResult): number {
  if (!result.ok) return 0;
  const devices: string[] = [];
  for (const hop of result.trace) {
    if (hop.direction !== 'request') break;
    if (devices.at(-1) !== hop.device) devices.push(hop.device);
    if (hop.event === 'deliver') break;
  }
  const n = Math.max(0, devices.length - 1);
  return (n * (n + 1)) / 2;
}

/** For every visible, powered device that is not a switch or an origin: can a packet get there, and from where. */
export function reachability(world: World, p: Progress): Map<string, Reach> {
  const net = simNetwork(world, p);
  const visible = visibleDevices(world, p);
  const out = new Map<string, Reach>();
  for (const d of world.network.devices) {
    if (!visible.has(d.id) || d.kind === 'switch' || p.origins.includes(d.id) || !isOnline(world, p, d.id)) continue;
    let best: Reach | undefined;
    for (const origin of p.origins) {
      if (!isOnline(world, p, origin)) continue;
      const goal = { flow: { from: origin, to: d.hostname ?? d.id, protocol: 'icmp' as const }, expect: 'reach' as const };
      const [g] = evaluateGoals(net, [goal]);
      if (!g) continue;
      // The packet must arrive at this device, not at another one that has the same address.
      const deliveredTo = g.result.trace.find((h) => h.direction === 'request' && h.event === 'deliver')?.device;
      const ok = g.met && deliveredTo === d.id;
      const result = g.met && deliveredTo && deliveredTo !== d.id ? deliveredElsewhere(g.result, d, deliveredTo) : g.result;
      const r: Reach = { device: d.id, origin, ok, result, points: ok ? routePoints(g.result) : 0 };
      if (!best || (r.ok && (!best.ok || r.points > best.points))) best = r;
    }
    if (best) out.set(d.id, best);
  }
  return out;
}

/**
 * The packet arrived, but at another device that has the address the target was given: show it stopping
 * there, and blame the target's address.
 */
function deliveredElsewhere(result: SimResult, target: Device, at: string): SimResult {
  const end = result.trace.findIndex((h) => h.direction === 'request' && h.event === 'deliver');
  const iface = target.interfaces.find((i) => i.ip !== undefined) ?? target.interfaces[0];
  return {
    ok: false,
    trace: result.trace.slice(0, end + 1),
    failure: {
      at,
      layer: 'L3',
      reason: 'ADDRESS_ELSEWHERE',
      direction: 'request',
      ...(iface ? { slot: { device: target.id, iface: iface.id, field: 'ip' as const } } : {}),
    },
  };
}

export function incomePerSecond(reach: Map<string, Reach>): number {
  let sum = 0;
  for (const r of reach.values()) if (r.ok) sum += r.points;
  return sum / INCOME_DIVISOR;
}
