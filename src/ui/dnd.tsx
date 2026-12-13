import type { ReactNode } from 'react';
import type { SlotField, SlotRef } from '../sim/types';

export function slotKey(ref: SlotRef): string {
  return `slot:${ref.device}:${ref.iface}:${ref.field}`;
}

export function parseSlotKey(key: string): SlotRef | null {
  const [tag, device, iface, field] = key.split(':');
  if (tag !== 'slot' || !device || !iface || !field) return null;
  return { device, iface, field: field as SlotField };
}

/** Placeholder until drag and drop is wired in (Task 6). */
export function Draggable({ children }: { id: string; children: ReactNode }) {
  return <>{children}</>;
}

export function Droppable({ children }: { id: string; disabled?: boolean; children: ReactNode }) {
  return <>{children}</>;
}
