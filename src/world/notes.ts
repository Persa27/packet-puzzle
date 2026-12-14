import { gatewayLinks } from '../game/gateway';
import { inputKey } from '../game/state';
import type { SlotField } from '../sim/types';
import { reachability } from './reach';
import { simNetwork, visibleScene } from './scene';
import type { Progress, World } from './schema';
import { weaponFor } from './weapons';

/** The settings the review notebook explains, in the order the player meets them. */
export const CONCEPTS = ['ip', 'mask', 'gateway', 'dns'] as const satisfies readonly SlotField[];
export type Concept = (typeof CONCEPTS)[number];

/** A page is open once the player can set that field. */
export function conceptOpen(p: Progress, c: Concept): boolean {
  const w = weaponFor(c);
  return w === null || p.weapons.includes(w);
}

export interface Example {
  device: string;
  value: string;
  /** the device that has this address, for gateways and DNS servers */
  owner?: string;
}

/**
 * Values on this map that work now: the starting PC's own address and mask, typed addresses and masks of
 * devices that packets reach, gateways whose arrow says "exit", and DNS servers that have found a name.
 */
export function workingExamples(world: World, p: Progress): Record<Concept, Example[]> {
  const out: Record<Concept, Example[]> = { ip: [], mask: [], gateway: [], dns: [] };
  const origin = world.network.devices.find((d) => d.id === world.origin)?.interfaces[0];
  if (origin?.ip) out.ip.push({ device: world.origin, value: origin.ip });
  if (origin?.mask) out.mask.push({ device: world.origin, value: origin.mask });

  const reach = reachability(world, p);
  const net = simNetwork(world, p);
  const ownerOf = (ip: string) => net.devices.find((d) => d.interfaces.some((i) => i.ip === ip))?.id;
  const gateways = gatewayLinks(visibleScene(world, p), p.entries);
  const namesFound = world.network.devices.some((d) => d.hostname !== undefined && reach.get(d.id)?.ok);

  for (const input of world.inputs) {
    const { device, field } = input.slot;
    if (!(CONCEPTS as readonly string[]).includes(field) || !conceptOpen(p, field as Concept)) continue;
    const octets = p.entries[inputKey(input.slot)] ?? [];
    if (octets.length !== 4 || octets.some((o) => !/^\d+$/.test(o))) continue;
    const value = octets.join('.');
    const works =
      field === 'ip' || field === 'mask'
        ? reach.get(device)?.ok === true
        : field === 'gateway'
          ? gateways.some((g) => g.from === device && g.state === 'ok')
          : field === 'dns'
            ? namesFound
            : false;
    if (!works) continue;
    const owner = field === 'gateway' || field === 'dns' ? ownerOf(value) : undefined;
    out[field as Concept].push({ device, value, ...(owner ? { owner } : {}) });
  }
  return out;
}
