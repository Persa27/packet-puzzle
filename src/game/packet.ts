import type { Direction, Network, SimFailure, SimResult } from '../sim/types';

/** One stop of the packet on the board. Switches are included, so the packet follows the drawn links. */
export interface PacketStep {
  device: string;
  direction: Direction;
  /** the router rewrote an address here (NAT): the source going out, the destination coming back */
  nat?: { field: 'src' | 'dst'; before: string; after: string };
}

export interface PacketRun {
  steps: PacketStep[];
  /** index in steps where the request reached its destination; null if it never did */
  arrivedAt: number | null;
  /** set when the packet stopped; it stops at the last step */
  failure?: SimFailure;
}

/** Time for one link, and the pause at the end before the run starts again. */
export const LEG_MS = 650;
export const HOLD_MS = 1600;

/** Devices between two routing hops, following links through switches only. */
function linkPath(net: Network, from: string, to: string): string[] {
  if (from === to) return [from];
  const kind = new Map(net.devices.map((d) => [d.id, d.kind]));
  const next = new Map<string, string[]>();
  for (const l of net.links) {
    next.set(l.a.device, [...(next.get(l.a.device) ?? []), l.b.device]);
    next.set(l.b.device, [...(next.get(l.b.device) ?? []), l.a.device]);
  }
  const prev = new Map<string, string>([[from, from]]);
  const queue = [from];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur === to) break;
    // Only switches are passed through; any other device is a hop of its own in the trace.
    if (cur !== from && kind.get(cur) !== 'switch') continue;
    for (const n of next.get(cur) ?? []) {
      if (!prev.has(n)) {
        prev.set(n, cur);
        queue.push(n);
      }
    }
  }
  if (!prev.has(to)) return [from, to];
  const path = [to];
  while (path[0] !== from) path.unshift(prev.get(path[0]!)!);
  return path;
}

/** Turns a simulation result into the route the packet takes on the board. */
export function packetRun(net: Network, result: SimResult): PacketRun {
  const hops: { device: string; direction: Direction; deliver: boolean; nat?: PacketStep['nat'] }[] = [];
  result.trace.forEach((h, i) => {
    const last = hops[hops.length - 1];
    const deliver = h.event === 'deliver' && h.direction === 'request';
    // A NAT hop records the addresses after the rewrite; the hop before it has them as they were.
    const before = result.trace[i - 1];
    let nat: PacketStep['nat'];
    if (h.event === 'nat' && before) {
      if (before.src !== h.src) nat = { field: 'src', before: before.src, after: h.src };
      else if (before.dst !== h.dst) nat = { field: 'dst', before: before.dst, after: h.dst };
    }
    if (last && last.device === h.device) {
      last.deliver ||= deliver;
      if (nat) last.nat = nat;
      return;
    }
    hops.push({ device: h.device, direction: h.direction, deliver, ...(nat ? { nat } : {}) });
  });
  const failure = result.failure;
  if (failure && hops[hops.length - 1]?.device !== failure.at) {
    hops.push({ device: failure.at, direction: failure.direction, deliver: false });
  }

  const steps: PacketStep[] = [];
  let arrivedAt: number | null = null;
  hops.forEach((h, i) => {
    const prev = hops[i - 1];
    const between = prev ? linkPath(net, prev.device, h.device).slice(1, -1) : [];
    for (const device of between) steps.push({ device, direction: h.direction });
    steps.push({ device: h.device, direction: h.direction, ...(h.nat ? { nat: h.nat } : {}) });
    if (h.deliver && arrivedAt === null) arrivedAt = steps.length - 1;
  });
  return failure ? { steps, arrivedAt, failure } : { steps, arrivedAt };
}

export function runDuration(run: Pick<PacketRun, 'steps'>): number {
  return Math.max(0, run.steps.length - 1) * LEG_MS + HOLD_MS;
}

/** Where the packet is `ms` after the run started. The run repeats forever. */
export function packetAt(run: Pick<PacketRun, 'steps'>, ms: number): { from: number; to: number; f: number; ended: boolean } {
  const legs = run.steps.length - 1;
  if (legs <= 0) return { from: 0, to: 0, f: 1, ended: true };
  const t = ms % runDuration(run);
  if (t >= legs * LEG_MS) return { from: legs, to: legs, f: 1, ended: true };
  const from = Math.floor(t / LEG_MS);
  return { from, to: from + 1, f: (t - from * LEG_MS) / LEG_MS, ended: false };
}
