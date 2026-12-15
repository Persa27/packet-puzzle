import type { Scene } from './scene';
import type { Interface, SlotField, SlotRef } from '../sim/types';
import { octetsToValue } from '../levels/apply';
import { findInput, inputKey, parseOctet, type Entries } from './state';

export interface SlotView {
  ref: SlotRef;
  /** effective value: the typed address once every box is valid, else the level's value */
  value: string | undefined;
  /** the octet boxes when the player types this field; null when it is fixed */
  input: { texts: string[]; editable: boolean[] } | null;
}

const FIELDS: SlotField[] = ['ip', 'mask', 'gateway', 'dns', 'dhcp'];

function baseValue(i: Interface, field: SlotField): string | undefined {
  if (field === 'dhcp') return i.dhcp ? 'on' : undefined;
  return i[field];
}

/** The slots shown in the settings panel for one device. */
export function deviceSlots(scene: Scene, entries: Entries, device: string): SlotView[] {
  const d = scene.network.devices.find((x) => x.id === device);
  if (!d || d.kind === 'switch' || d.kind === 'internet') return [];
  // A device known by name keeps its address hidden: finding it is DNS's job.
  if (d.hostname !== undefined) return [];

  const views: SlotView[] = [];
  for (const i of d.interfaces) {
    for (const field of FIELDS) {
      const ref: SlotRef = { device, iface: i.id, field };
      const input = findInput(scene.inputs, ref);
      const base = baseValue(i, field);
      const usable = scene.fields?.includes(field) ?? true;
      const always = d.kind === 'router' ? field === 'ip' || field === 'mask' : usable && (field === 'ip' || field === 'mask' || field === 'gateway');
      if (!always && base === undefined && !input) continue;
      if (!input) {
        views.push({ ref, value: base, input: null });
        continue;
      }
      const texts = entries[inputKey(ref)] ?? [];
      views.push({
        ref,
        value: octetsToValue(texts.map(parseOctet)),
        input: { texts, editable: [0, 1, 2, 3].map((k) => input.editable.includes(k)) },
      });
    }
  }
  return views;
}

export interface BubbleLine {
  /** `field: 'name'` is the host name of a device known by name */
  slot: Omit<SlotRef, 'field'> & { field: SlotField | 'name' };
  /** effective value; null means the slot is shown but still empty */
  value: string | null;
  input: SlotView['input'];
}
export interface BubbleBlock {
  iface: string;
  lines: BubbleLine[];
}

/** What a device's speech bubble on the board says: its network settings, per interface. Lines are slots. */
export function bubbleInfo(scene: Scene, entries: Entries, device: string): BubbleBlock[] {
  const d = scene.network.devices.find((x) => x.id === device);
  if (!d || d.kind === 'switch') return [];
  // A device known by name shows only its name: its address is what DNS finds out.
  if (d.hostname !== undefined) {
    const first = d.interfaces[0]?.id ?? '';
    return [{ iface: first, lines: [{ slot: { device, iface: first, field: 'name' }, value: d.hostname, input: null }] }];
  }
  if (d.kind === 'internet') {
    return d.interfaces.map((i) => ({
      iface: i.id,
      lines: (['ip', 'mask'] as const).map((field) => ({
        slot: { device, iface: i.id, field },
        value: i[field] ?? null,
        input: null,
      })),
    }));
  }
  const views = deviceSlots(scene, entries, device);
  return d.interfaces.map((i) => {
    const lines: BubbleLine[] = [];
    for (const v of views.filter((x) => x.ref.iface === i.id)) {
      const value = v.value ?? null;
      // Routers list only what they have; hosts also show empty slots so the player sees the gap.
      if (d.kind === 'router' && value === null) continue;
      if (v.ref.field === 'dhcp' && value === null && v.input === null) continue;
      lines.push({ slot: v.ref, value, input: v.input });
    }
    return { iface: i.id, lines };
  });
}
