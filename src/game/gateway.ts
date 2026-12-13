import type { Scene } from './scene';
import { inSubnet } from '../sim/ip';
import type { Device } from '../sim/types';
import { deviceSlots } from './slots';
import type { Entries } from './state';

export type GatewayState = 'ok' | 'self' | 'outside' | 'notRouter' | 'nobody';

export interface GatewayLink {
  from: string;
  /** the device that owns the gateway address, when there is one to draw to */
  to: string | null;
  state: GatewayState;
}

const forwards = (d: Device) => d.forwarding ?? (d.kind === 'router' || d.kind === 'internet');

/**
 * Where each typed gateway points: one link per device whose gateway the player types, once it is a
 * complete address. Fixed gateways (a server's, a router's) are not drawn, to keep the board quiet.
 */
export function gatewayLinks(scene: Scene, entries: Entries): GatewayLink[] {
  const values = new Map<string, { iface: string; ip?: string; mask?: string; gateway?: string }[]>();
  for (const d of scene.network.devices) {
    if (d.kind === 'internet') {
      values.set(d.id, d.interfaces.map((i) => ({ iface: i.id, ip: i.ip, mask: i.mask })));
      continue;
    }
    const views = deviceSlots(scene, entries, d.id);
    values.set(
      d.id,
      d.interfaces.map((i) => {
        const v = (field: 'ip' | 'mask' | 'gateway') => views.find((x) => x.ref.iface === i.id && x.ref.field === field)?.value;
        return { iface: i.id, ip: v('ip'), mask: v('mask'), gateway: v('gateway') };
      }),
    );
  }
  const ownerOf = (ip: string) => scene.network.devices.find((d) => (values.get(d.id) ?? []).some((i) => i.ip === ip));

  const links: GatewayLink[] = [];
  for (const input of scene.inputs) {
    if (input.slot.field !== 'gateway') continue;
    const from = input.slot.device;
    const own = (values.get(from) ?? []).find((i) => i.iface === input.slot.iface);
    const gateway = own?.gateway;
    if (!own || gateway === undefined) continue;
    const owner = ownerOf(gateway);
    if (owner?.id === from) links.push({ from, to: from, state: 'self' });
    else if (own.ip === undefined || own.mask === undefined || !inSubnet(gateway, own.ip, own.mask))
      links.push({ from, to: owner?.id ?? null, state: 'outside' });
    else if (!owner) links.push({ from, to: null, state: 'nobody' });
    else links.push({ from, to: owner.id, state: forwards(owner) ? 'ok' : 'notRouter' });
  }
  return links;
}
