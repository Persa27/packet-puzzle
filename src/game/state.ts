import type { Attempt, Card, Level, Placement } from '../levels/schema';
import type { SlotRef } from '../sim/types';
import { deviceSlots, hasOpenSlots } from './slots';

export interface PlayState {
  placements: Placement[];
  selectedCard: string | null;
  selectedDevice: string | null;
  sends: number;
}

export type PlaceResult =
  | { ok: true; state: PlayState }
  | { ok: false; reason: 'LOCKED' | 'KIND_MISMATCH' | 'UNKNOWN_CARD' | 'UNKNOWN_SLOT' };

export function sameSlot(a: SlotRef, b: SlotRef): boolean {
  return a.device === b.device && a.iface === b.iface && a.field === b.field;
}

export function initialState(level: Level): PlayState {
  const first = level.network.devices.find((d) => hasOpenSlots(level, d.id));
  return { placements: [], selectedCard: null, selectedDevice: first?.id ?? null, sends: 0 };
}

/** Puts a card into a slot. The card leaves its old slot; a card already in the slot returns to the hand. */
export function place(level: Level, s: PlayState, cardId: string, slot: SlotRef): PlaceResult {
  const card = level.hand.find((c) => c.id === cardId);
  if (!card) return { ok: false, reason: 'UNKNOWN_CARD' };
  const d = level.network.devices.find((x) => x.id === slot.device);
  if (!d || !d.interfaces.some((i) => i.id === slot.iface)) return { ok: false, reason: 'UNKNOWN_SLOT' };
  if (d.kind === 'router' || level.lockedSlots.some((l) => sameSlot(l, slot))) return { ok: false, reason: 'LOCKED' };
  if (card.kind !== slot.field) return { ok: false, reason: 'KIND_MISMATCH' };
  const placements = s.placements.filter((p) => p.card !== cardId && !sameSlot(p.slot, slot));
  return { ok: true, state: { ...s, placements: [...placements, { card: cardId, slot }], selectedCard: null } };
}

export function removeFrom(s: PlayState, slot: SlotRef): PlayState {
  return { ...s, placements: s.placements.filter((p) => !sameSlot(p.slot, slot)) };
}

export function selectCard(s: PlayState, card: string | null): PlayState {
  return { ...s, selectedCard: s.selectedCard === card ? null : card };
}

export function selectDevice(s: PlayState, device: string): PlayState {
  return { ...s, selectedDevice: device };
}

export function handCards(level: Level, s: PlayState): Card[] {
  const used = new Set(s.placements.map((p) => p.card));
  return level.hand.filter((c) => !used.has(c.id));
}

export function cardAt(s: PlayState, slot: SlotRef): string | null {
  return s.placements.find((p) => sameSlot(p.slot, slot))?.card ?? null;
}

export function toAttempt(s: PlayState): Attempt {
  return { placements: s.placements, tools: [] };
}

/**
 * The slot a card dropped on a device goes into: an empty slot of its kind first, then one holding a
 * card the player placed. Never a locked slot or a value that came with the level.
 */
export function dropTarget(level: Level, s: PlayState, cardId: string, device: string): SlotRef | null {
  const card = level.hand.find((c) => c.id === cardId);
  const candidates = deviceSlots(level, s, device).filter((v) => !v.locked && v.ref.field === card?.kind);
  const target = candidates.find((v) => v.value === undefined) ?? candidates.find((v) => v.placed !== null);
  return target?.ref ?? null;
}
