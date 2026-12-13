import type { Network, SlotRef } from '../sim/types';
import type { Input, InputValue, Octet } from './schema';

export const sameSlot = (a: SlotRef, b: SlotRef): boolean => a.device === b.device && a.iface === b.iface && a.field === b.field;

/** '10.0.0.1' for four octets, undefined while any is blank. */
export function octetsToValue(octets: readonly Octet[]): string | undefined {
  return octets.length === 4 && octets.every((o) => o !== null) ? octets.join('.') : undefined;
}

/**
 * Writes each input's octets over a copy of the network: the given value for its slot, else its initial
 * octets. A field with a blank octet is left unset. Never mutates the network.
 */
export function applyInputs(network: Network, inputs: Input[], values: InputValue[]): Network {
  const net = structuredClone(network);
  for (const input of inputs) {
    const { device, iface: ifaceId, field } = input.slot;
    const iface = net.devices.find((d) => d.id === device)?.interfaces.find((i) => i.id === ifaceId);
    if (!iface || field === 'dhcp') continue;
    const octets = values.find((v) => sameSlot(v.slot, input.slot))?.octets ?? input.initial;
    const value = octetsToValue(octets);
    if (value === undefined) delete iface[field];
    else iface[field] = value;
  }
  return net;
}
