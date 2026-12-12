import type { Device, Interface, Link } from '../../src/sim/types';

/** A host (pc by default) with a single interface `eth0`. */
export function pc(id: string, iface: Partial<Interface> = {}, extra: Partial<Device> = {}): Device {
  return { id, kind: 'pc', interfaces: [{ id: 'eth0', ...iface }], ...extra };
}

/** A switch with ports p1..pN. */
export function sw(id: string, ports: number): Device {
  return {
    id,
    kind: 'switch',
    interfaces: Array.from({ length: ports }, (_, i) => ({ id: `p${i + 1}` })),
  };
}

export function router(id: string, interfaces: Interface[], extra: Partial<Device> = {}): Device {
  return { id, kind: 'router', interfaces, ...extra };
}

/** link('pc1:eth0', 'sw:p1') */
export function link(a: string, b: string): Link {
  const [ad = '', ai = ''] = a.split(':');
  const [bd = '', bi = ''] = b.split(':');
  return { a: { device: ad, iface: ai }, b: { device: bd, iface: bi } };
}
