import { octetsToValue } from '../levels/apply';
import type { Scene } from '../game/scene';
import { inputKey, parseOctet } from '../game/state';
import type { Network } from '../sim/types';
import type { Progress, World } from './schema';
import { weaponFor } from './weapons';

export function isOnline(world: World, p: Progress, id: string): boolean {
  return !world.offline.includes(id) || p.powered.includes(id);
}

const owns = (p: Progress, field: Parameters<typeof weaponFor>[0]) => {
  const w = weaponFor(field);
  return w === null || p.weapons.includes(w);
};

/** The network as it is now: offline devices left out, typed values written in, unowned fields unset. */
export function simNetwork(world: World, p: Progress): Network {
  const net = structuredClone(world.network);
  net.devices = net.devices.filter((d) => isOnline(world, p, d.id));
  const online = new Set(net.devices.map((d) => d.id));
  net.links = net.links.filter((l) => online.has(l.a.device) && online.has(l.b.device));
  for (const input of world.inputs) {
    const { device, iface: ifaceId, field } = input.slot;
    const iface = net.devices.find((d) => d.id === device)?.interfaces.find((i) => i.id === ifaceId);
    if (!iface || field === 'dhcp') continue;
    const value = owns(p, field) ? octetsToValue((p.entries[inputKey(input.slot)] ?? []).map(parseOctet)) : undefined;
    if (value === undefined) delete iface[field];
    else iface[field] = value;
  }
  return net;
}

export function areaOf(world: World, device: string): string | undefined {
  return world.areas.find((a) => a.devices.includes(device))?.id;
}

/** Areas joined to `area` by at least one link. */
export function areaNeighbours(world: World, area: string): string[] {
  const out = new Set<string>();
  for (const l of world.network.links) {
    const a = areaOf(world, l.a.device);
    const b = areaOf(world, l.b.device);
    if (a === area && b && b !== area) out.add(b);
    if (b === area && a && a !== area) out.add(a);
  }
  return [...out];
}

export function visibleDevices(world: World, p: Progress): Set<string> {
  return new Set(world.areas.filter((a) => p.revealed.includes(a.id)).flatMap((a) => a.devices));
}

/** What the board shows: revealed areas (offline devices included), with the fields the player owns. */
export function visibleScene(world: World, p: Progress): Scene {
  const visible = visibleDevices(world, p);
  const network = structuredClone(world.network);
  network.devices = network.devices.filter((d) => visible.has(d.id));
  network.links = network.links.filter((l) => visible.has(l.a.device) && visible.has(l.b.device));
  // Typed fields hold no value of their own: unowned ones read as unset.
  for (const input of world.inputs) {
    const iface = network.devices.find((d) => d.id === input.slot.device)?.interfaces.find((i) => i.id === input.slot.iface);
    if (iface && input.slot.field !== 'dhcp') delete iface[input.slot.field];
  }
  return {
    network,
    layout: world.layout,
    inputs: world.inputs.filter((i) => visible.has(i.slot.device) && owns(p, i.slot.field)),
    // An empty gateway the player cannot set yet is only noise.
    fields: ['ip', 'mask', ...p.weapons],
  };
}

/** Where the view starts: the first shown area still to open, else the starting device's area. */
export function startFocus(world: World, p: Progress): string | null {
  const open = world.areas.find((a) => p.revealed.includes(a.id) && !p.opened.includes(a.target));
  return open?.id ?? areaOf(world, world.origin) ?? null;
}
