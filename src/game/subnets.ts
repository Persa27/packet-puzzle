import type { Level } from '../levels/schema';
import { formatIPv4, maskToPrefix, parseIPv4, prefixMaskBits } from '../sim/ip';
import { deviceSlots } from './slots';
import type { PlayState } from './state';

/** '192.168.1.0/24', or null when ip or mask is missing or invalid. */
export function networkKey(ip: string | undefined, mask: string | undefined): string | null {
  if (ip === undefined || mask === undefined) return null;
  const n = parseIPv4(ip);
  const prefix = maskToPrefix(mask);
  if (n === null || prefix === null) return null;
  return `${formatIPv4((n & prefixMaskBits(prefix)) >>> 0)}/${prefix}`;
}

/** Device id → the networks its interfaces belong to, with the player's input applied (DHCP not applied). */
export function deviceNetworks(level: Level, s: PlayState): Map<string, string[]> {
  const result = new Map<string, string[]>();
  for (const d of level.network.devices) {
    if (d.kind === 'switch') continue;
    const views = d.kind === 'internet' ? [] : deviceSlots(level, s, d.id);
    const keys = new Set<string>();
    for (const i of d.interfaces) {
      const value = (field: 'ip' | 'mask') =>
        d.kind === 'internet' ? i[field] : views.find((v) => v.ref.iface === i.id && v.ref.field === field)?.value;
      const key = networkKey(value('ip'), value('mask'));
      if (key) keys.add(key);
    }
    result.set(d.id, [...keys]);
  }
  return result;
}

const PALETTE = ['#7cc4ff', '#9be3b0', '#ffc78a', '#d6a8ff', '#ff9fc4', '#8fe0e0'];

/**
 * Pastel colors for the networks on the board. Keys are sorted numerically so the result does not
 * depend on input order, and different networks get different colors (the palette repeats after 6).
 */
export function networkColors(keys: Iterable<string>): Map<string, string> {
  const sorted = [...new Set(keys)].sort((a, b) => {
    const [ia = '', pa = '0'] = a.split('/');
    const [ib = '', pb = '0'] = b.split('/');
    return (parseIPv4(ia) ?? 0) - (parseIPv4(ib) ?? 0) || Number(pa) - Number(pb);
  });
  return new Map(sorted.map((k, i) => [k, PALETTE[i % PALETTE.length]!]));
}
