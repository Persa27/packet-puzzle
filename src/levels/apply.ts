import { applyFakeDhcp } from '../sim/tools';
import type { Network, SlotRef } from '../sim/types';
import type { Attempt, Input, Level, Octet } from './schema';

export type AttemptErrorCode = 'UNKNOWN_INPUT' | 'FIXED_OCTET_CHANGED' | 'UNKNOWN_TOOL';

export class AttemptError extends Error {
  constructor(
    readonly code: AttemptErrorCode,
    detail: string,
  ) {
    super(`${code}: ${detail}`);
    this.name = 'AttemptError';
  }
}

export const sameSlot = (a: SlotRef, b: SlotRef): boolean => a.device === b.device && a.iface === b.iface && a.field === b.field;

/** '10.0.0.1' for four octets, undefined while any is blank. */
export function octetsToValue(octets: readonly Octet[]): string | undefined {
  return octets.length === 4 && octets.every((o) => o !== null) ? octets.join('.') : undefined;
}

/** The octets an attempt gives an input, or its initial ones. Throws when a fixed octet was changed. */
function octetsFor(input: Input, attempt: Attempt): readonly Octet[] {
  const given = attempt.inputs.find((v) => sameSlot(v.slot, input.slot))?.octets;
  if (!given) return input.initial;
  given.forEach((o, i) => {
    if (!input.editable.includes(i) && o !== input.initial[i]) {
      const { device, iface, field } = input.slot;
      throw new AttemptError('FIXED_OCTET_CHANGED', `${device}:${iface}:${field}[${i}]`);
    }
  });
  return given;
}

/** Writes every input's octets over the level network, then applies tool uses. Never mutates the level. */
export function applyAttempt(level: Level, attempt: Attempt): Network {
  for (const v of attempt.inputs) {
    if (!level.inputs.some((i) => sameSlot(i.slot, v.slot))) {
      throw new AttemptError('UNKNOWN_INPUT', `${v.slot.device}:${v.slot.iface}:${v.slot.field}`);
    }
  }
  let net = structuredClone(level.network);
  for (const input of level.inputs) {
    const { device, iface: ifaceId, field } = input.slot;
    const iface = net.devices.find((d) => d.id === device)?.interfaces.find((i) => i.id === ifaceId);
    if (!iface || field === 'dhcp') throw new AttemptError('UNKNOWN_INPUT', `${device}:${ifaceId}:${field}`);
    const value = octetsToValue(octetsFor(input, attempt));
    if (value === undefined) delete iface[field];
    else iface[field] = value;
  }

  for (const use of attempt.tools) {
    const tool = level.tools.find((t) => t.id === use.tool);
    if (!tool) throw new AttemptError('UNKNOWN_TOOL', use.tool);
    if (tool.tool === 'fakeDhcp' && tool.pool) net = applyFakeDhcp(net, use.by, tool.pool);
    // pingScan only reveals information; it does not change the network.
  }
  return net;
}

export function energyUsed(level: Level, attempt: Attempt): number {
  return attempt.tools.reduce((sum, use) => sum + (level.tools.find((t) => t.id === use.tool)?.cost ?? 0), 0);
}

/** Editable octets that differ from their starting value (a filled blank counts), plus tool uses. */
export function moveCount(level: Level, attempt: Attempt): number {
  let moves = attempt.tools.length;
  for (const input of level.inputs) {
    const given = attempt.inputs.find((v) => sameSlot(v.slot, input.slot))?.octets;
    if (!given) continue;
    for (const i of input.editable) if (given[i] !== input.initial[i]) moves++;
  }
  return moves;
}
