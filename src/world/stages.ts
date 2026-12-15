import type { Device, SlotRef } from '../sim/types';
import { world as chapter1 } from './map';
import type { Input } from '../levels/schema';
import type { Area, World } from './schema';
import { weaponFor, type WeaponId } from './weapons';

/** One short puzzle, picked from the home screen. */
export interface Stage {
  id: string;
  /** i18n keys */
  title: string;
  lead: string;
  clear: string;
  world: World;
}

const sameSlot = (a: SlotRef, b: SlotRef) => a.device === b.device && a.iface === b.iface && a.field === b.field;

interface Cut {
  areas: Area[];
  /** typed fields this stage leaves fixed, with their values written in */
  fixed?: { slot: SlotRef; value: string }[];
  startWeapons?: WeaponId[];
  goal: string;
}

/**
 * A stage cut out of the first chapter's map: its areas' devices and the links between them. Router
 * interfaces that lead nowhere in the stage are left out, and so are inputs on devices not in it.
 */
function cut({ areas, fixed = [], startWeapons = [], goal }: Cut): World {
  const ids = new Set(areas.flatMap((a) => a.devices));
  const links = chapter1.network.links.filter((l) => ids.has(l.a.device) && ids.has(l.b.device));
  const used = new Set(links.flatMap((l) => [`${l.a.device}:${l.a.iface}`, `${l.b.device}:${l.b.iface}`]));
  const devices: Device[] = chapter1.network.devices
    .filter((d) => ids.has(d.id))
    .map((d) => (d.kind === 'router' ? { ...d, interfaces: d.interfaces.filter((i) => used.has(`${d.id}:${i.id}`)) } : d))
    .map((d) => ({
      ...d,
      interfaces: d.interfaces.map((i) => {
        const f = fixed.filter((x) => x.slot.device === d.id && x.slot.iface === i.id);
        return f.reduce((iface, x) => ({ ...iface, [x.slot.field]: x.value }), i);
      }),
    }));
  // A field the stage never hands over would only sit there greyed out.
  const usable = (slot: SlotRef) => {
    const w = weaponFor(slot.field);
    return w === null || startWeapons.includes(w);
  };
  const keep = (slot: SlotRef) => ids.has(slot.device) && usable(slot) && !fixed.some((f) => sameSlot(f.slot, slot));
  const inputs: Input[] = chapter1.inputs.filter((i) => keep(i.slot));
  const areaIds = new Set(areas.map((a) => a.id));
  return {
    ...chapter1,
    network: { devices, links },
    layout: Object.fromEntries(Object.entries(chapter1.layout).filter(([id]) => ids.has(id))),
    areas,
    startWeapons,
    offline: chapter1.offline.filter((d) => ids.has(d)),
    inputs,
    gimmicks: chapter1.gimmicks.filter((g) => ids.has(g.when)),
    rewards: [],
    goal,
    solution: chapter1.solution.filter((s) => keep(s.input.slot)),
    misconceptions: chapter1.misconceptions.filter((m) => areaIds.has(m.area)),
  };
}

const area = (id: string) => chapter1.areas.find((a) => a.id === id)!;
/** The home LAN beyond the home PC's own switch: the router, kept as the way out. */
const homeWithRouter: Area = { ...area('home'), id: 'lan', devices: ['home', 'sw1', 'r1'], target: 'r1', hint: area('town').hint };

export const STAGES: Stage[] = [
  {
    id: '1',
    title: 'stage.1.title',
    lead: 'stage.1.lead',
    clear: 'stage.1.clear',
    world: cut({ areas: [{ ...area('home'), devices: ['home', 'sw1', 'pc2'] }, area('back'), area('study')], goal: 'tablet' }),
  },
  {
    id: '2',
    title: 'stage.2.title',
    lead: 'stage.2.lead',
    clear: 'stage.2.clear',
    world: cut({ areas: [homeWithRouter, area('town'), area('apartment')], startWeapons: ['gateway'], goal: 'pc4' }),
  },
  {
    id: '3',
    title: 'stage.3.title',
    lead: 'stage.3.lead',
    clear: 'stage.3.clear',
    world: cut({
      areas: [{ ...homeWithRouter, hint: area('admin').hint }, area('admin'), area('net'), area('names'), area('oz')],
      fixed: [{ slot: { device: 'home', iface: 'eth0', field: 'gateway' }, value: '192.168.1.1' }],
      startWeapons: ['gateway', 'dns'],
      goal: 'oz',
    }),
  },
];

export function stageById(id: string | null | undefined): Stage | undefined {
  return STAGES.find((s) => s.id === id);
}
