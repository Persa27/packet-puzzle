import type { Level } from '../levels/schema';
import type { Interface, SlotField, SlotRef } from '../sim/types';
import { octetsToValue } from '../levels/apply';
import { findInput, inputKey, parseOctet, type PlayState } from './state';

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
export function deviceSlots(level: Level, s: PlayState, device: string): SlotView[] {
  const d = level.network.devices.find((x) => x.id === device);
  if (!d || d.kind === 'switch' || d.kind === 'internet') return [];

  const views: SlotView[] = [];
  for (const i of d.interfaces) {
    for (const field of FIELDS) {
      const ref: SlotRef = { device, iface: i.id, field };
      const input = findInput(level, ref);
      const base = baseValue(i, field);
      const always = d.kind === 'router' ? field === 'ip' || field === 'mask' : field === 'ip' || field === 'mask' || field === 'gateway';
      if (!always && base === undefined && !input) continue;
      if (!input) {
        views.push({ ref, value: base, input: null });
        continue;
      }
      const texts = s.entries[inputKey(ref)] ?? [];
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
  slot: SlotRef;
  /** effective value; null means the slot is shown but still empty */
  value: string | null;
  input: SlotView['input'];
}
export interface BubbleBlock {
  iface: string;
  lines: BubbleLine[];
}

/** What a device's speech bubble on the board says: its network settings, per interface. Lines are slots. */
export function bubbleInfo(level: Level, s: PlayState, device: string): BubbleBlock[] {
  const d = level.network.devices.find((x) => x.id === device);
  if (!d || d.kind === 'switch') return [];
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
  const views = deviceSlots(level, s, device);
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
