import type { Level } from '../levels/schema';
import type { Interface, SlotField, SlotRef } from '../sim/types';
import { cardAt, sameSlot, type PlayState } from './state';

/** True when the device has an empty, unlocked slot that some hand card could fill. */
export function hasOpenSlots(level: Level, device: string): boolean {
  const d = level.network.devices.find((x) => x.id === device);
  if (!d || d.kind === 'switch' || d.kind === 'internet' || d.kind === 'router') return false;
  const kinds = new Set<SlotField>(level.hand.map((c) => c.kind));
  return d.interfaces.some((i) =>
    [...kinds].some(
      (field) =>
        (field === 'dhcp' ? !i.dhcp : i[field] === undefined) &&
        !level.lockedSlots.some((l) => l.device === device && l.iface === i.id && l.field === field),
    ),
  );
}

export interface SlotView {
  ref: SlotRef;
  /** value from the level data */
  base: string | undefined;
  /** card id placed by the player */
  placed: string | null;
  /** effective value: placed card's value, else base */
  value: string | undefined;
  locked: boolean;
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
  const handKinds = new Set<SlotField>(level.hand.map((c) => c.kind));
  const isLocked = (ref: SlotRef) => d.kind === 'router' || level.lockedSlots.some((l) => sameSlot(l, ref));

  const views: SlotView[] = [];
  for (const i of d.interfaces) {
    for (const field of FIELDS) {
      const ref: SlotRef = { device, iface: i.id, field };
      const base = baseValue(i, field);
      const always = d.kind === 'router' ? field === 'ip' || field === 'mask' : field === 'ip' || field === 'mask' || field === 'gateway';
      const shown =
        always || base !== undefined || (d.kind !== 'router' && (handKinds.has(field) || level.lockedSlots.some((l) => sameSlot(l, ref))));
      if (!shown) continue;
      const placed = cardAt(s, ref);
      const card = placed ? level.hand.find((c) => c.id === placed) : undefined;
      views.push({ ref, base, placed, value: card?.value ?? base, locked: isLocked(ref) });
    }
  }
  return views;
}

export type BubbleField = 'ip' | 'mask' | 'gateway' | 'dns' | 'dhcp';
export interface BubbleBlock {
  iface: string;
  /** [field, value]; null means the slot is shown but still empty */
  lines: [BubbleField, string | null][];
}

/** What a device's speech bubble on the board says: its network settings, per interface. */
export function bubbleInfo(level: Level, s: PlayState, device: string): BubbleBlock[] {
  const d = level.network.devices.find((x) => x.id === device);
  if (!d || d.kind === 'switch') return [];
  if (d.kind === 'internet') {
    return d.interfaces.map((i) => ({
      iface: i.id,
      lines: [
        ['ip', i.ip ?? null],
        ['mask', i.mask ?? null],
      ],
    }));
  }
  const views = deviceSlots(level, s, device);
  return d.interfaces.map((i) => {
    const mine = views.filter((v) => v.ref.iface === i.id);
    const lines: [BubbleField, string | null][] = [];
    for (const v of mine) {
      const value = v.value ?? null;
      // Routers list only what they have; hosts also show empty ip/mask/gateway so the player sees the gap.
      if (d.kind === 'router' && value === null) continue;
      if (v.ref.field === 'dhcp' && value === null) continue;
      lines.push([v.ref.field, value]);
    }
    return { iface: i.id, lines };
  });
}
