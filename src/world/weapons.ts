import type { SlotField } from '../sim/types';

/** Weapons in the order they can be bought. ip and mask are always owned. */
export const WEAPONS = ['gateway', 'dns'] as const;
export type WeaponId = (typeof WEAPONS)[number];

/** The weapon that unlocks a field, or null for fields the player always has. */
export function weaponFor(field: SlotField): WeaponId | null {
  if (field === 'gateway') return 'gateway';
  if (field === 'dns') return 'dns';
  return null;
}
