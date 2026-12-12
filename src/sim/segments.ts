import type { LinkEnd, Network } from './types';

export function ifaceKey(device: string, iface: string): string {
  return `${device}:${iface}`;
}

/**
 * Computes L2 segments: interface key → segment id.
 * Link ends are joined, and every interface of a switch is joined together.
 */
export function computeSegments(net: Network): Map<string, string> {
  const parent = new Map<string, string>();
  const find = (k: string): string => {
    let root = k;
    while (parent.get(root) !== root) root = parent.get(root) ?? root;
    let cur = k;
    while (cur !== root) {
      const next = parent.get(cur) ?? root;
      parent.set(cur, root);
      cur = next;
    }
    return root;
  };
  const union = (a: string, b: string) => {
    if (!parent.has(a) || !parent.has(b)) return;
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(rb, ra);
  };

  for (const d of net.devices) for (const i of d.interfaces) {
    const k = ifaceKey(d.id, i.id);
    parent.set(k, k);
  }
  for (const d of net.devices) {
    if (d.kind !== 'switch') continue;
    const [first, ...rest] = d.interfaces;
    if (!first) continue;
    for (const i of rest) union(ifaceKey(d.id, first.id), ifaceKey(d.id, i.id));
  }
  for (const l of net.links) union(ifaceKey(l.a.device, l.a.iface), ifaceKey(l.b.device, l.b.iface));

  const result = new Map<string, string>();
  for (const k of parent.keys()) result.set(k, find(k));
  return result;
}

/** Interfaces (excluding switches) in the given segment that hold `ip`. */
export function findHostsByIp(
  net: Network,
  segments: Map<string, string>,
  segmentId: string,
  ip: string,
): LinkEnd[] {
  const found: LinkEnd[] = [];
  for (const d of net.devices) {
    if (d.kind === 'switch') continue;
    for (const i of d.interfaces) {
      if (i.ip === ip && segments.get(ifaceKey(d.id, i.id)) === segmentId) {
        found.push({ device: d.id, iface: i.id });
      }
    }
  }
  return found;
}
