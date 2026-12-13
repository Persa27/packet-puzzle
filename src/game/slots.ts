import type { Level } from '../levels/schema';
import type { SlotField } from '../sim/types';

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
