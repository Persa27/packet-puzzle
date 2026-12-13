import { sameSlot } from '../levels/apply';
import type { Attempt, Input, Level, Octet } from '../levels/schema';
import type { SlotRef } from '../sim/types';

export interface PlayState {
  /** inputKey(slot) → the text in each of the 4 octet boxes. Fixed boxes hold their value. */
  entries: Record<string, string[]>;
  selectedDevice: string | null;
}

export const inputKey = (slot: SlotRef): string => `${slot.device}:${slot.iface}:${slot.field}`;

/** An integer 0-255 written with 1-3 digits ('010' is 10), else null. */
export function parseOctet(text: string): Octet {
  if (!/^\d{1,3}$/.test(text)) return null;
  const n = Number(text);
  return n <= 255 ? n : null;
}

/** True when the box has text that is not a valid octet. */
export const isInvalid = (text: string): boolean => text !== '' && parseOctet(text) === null;

export function initialState(level: Level): PlayState {
  const entries: Record<string, string[]> = {};
  for (const input of level.inputs) entries[inputKey(input.slot)] = input.initial.map((o) => (o === null ? '' : String(o)));
  const first = level.network.devices.find((d) => level.inputs.some((i) => i.slot.device === d.id));
  return { entries, selectedDevice: first?.id ?? null };
}

export const findInput = (level: Level, slot: SlotRef): Input | undefined => level.inputs.find((i) => sameSlot(i.slot, slot));

function withTexts(s: PlayState, slot: SlotRef, texts: string[]): PlayState {
  return { ...s, entries: { ...s.entries, [inputKey(slot)]: texts } };
}

/** Sets the text of one box. Fixed boxes and unknown slots are left alone (the same state is returned). */
export function setOctet(level: Level, s: PlayState, slot: SlotRef, index: number, text: string): PlayState {
  const input = findInput(level, slot);
  const texts = s.entries[inputKey(slot)];
  if (!input || !texts || !input.editable.includes(index)) return s;
  return withTexts(s, slot, texts.map((t, i) => (i === index ? text : t)));
}

/**
 * Pastes a dotted text from box `index` onward. A full address (4 parts) fills only the boxes from
 * `index`, using its matching parts; fixed boxes are skipped.
 */
export function pasteOctets(level: Level, s: PlayState, slot: SlotRef, index: number, text: string): PlayState {
  const input = findInput(level, slot);
  const texts = s.entries[inputKey(slot)];
  if (!input || !texts) return s;
  const parts = text.trim().split('.');
  const values = parts.length === 4 ? parts.slice(index) : parts;
  const next = [...texts];
  values.forEach((v, k) => {
    const i = index + k;
    if (i < 4 && input.editable.includes(i)) next[i] = v.trim();
  });
  return withTexts(s, slot, next);
}

export function selectDevice(s: PlayState, device: string): PlayState {
  return { ...s, selectedDevice: device };
}

export function toAttempt(level: Level, s: PlayState): Attempt {
  return {
    inputs: level.inputs.map((input) => ({
      slot: input.slot,
      octets: (s.entries[inputKey(input.slot)] ?? []).map(parseOctet),
    })),
    tools: [],
  };
}
