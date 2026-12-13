import type { ReactNode } from 'react';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import type { SlotField, SlotRef } from '../sim/types';

export function slotKey(ref: SlotRef): string {
  return `slot:${ref.device}:${ref.iface}:${ref.field}`;
}

/** A bubble line is a second drop target for the same slot; dnd-kit needs a different id. */
export function bubbleKey(ref: SlotRef): string {
  return `bubble:${ref.device}:${ref.iface}:${ref.field}`;
}

export function deviceKey(id: string): string {
  return `device:${id}`;
}

/** A drop target id is a slot ('slot:…' in the panel, 'bubble:…' on the board) or a device ('device:id'). */
export function parseDropKey(key: string): { slot: SlotRef } | { device: string } | null {
  const [tag, a, b, c] = key.split(':');
  if ((tag === 'slot' || tag === 'bubble') && a && b && c) return { slot: { device: a, iface: b, field: c as SlotField } };
  if (tag === 'device' && a) return { device: a };
  return null;
}

/** Makes a hand card draggable. A short move (< 6px) still counts as a tap. */
export function Draggable({ id, children }: { id: string; children: ReactNode }) {
  // dnd-kit's aria attributes describe keyboard dragging, which is not offered: tap-to-place is the keyboard route.
  const { setNodeRef, listeners, isDragging } = useDraggable({ id });
  return (
    <span ref={setNodeRef} {...listeners} className={`drag${isDragging ? ' is-dragging' : ''}`}>
      {children}
    </span>
  );
}

export function Droppable({ id, disabled, children }: { id: string; disabled?: boolean; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id, disabled: disabled ?? false });
  return (
    <div ref={setNodeRef} className={`drop${isOver ? ' is-over' : ''}`}>
      {children}
    </div>
  );
}
