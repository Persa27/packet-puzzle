import { applyFakeDhcp } from '../sim/tools';
import type { Network } from '../sim/types';
import type { Attempt, Level } from './schema';

export type AttemptErrorCode =
  | 'UNKNOWN_CARD'
  | 'CARD_USED_TWICE'
  | 'LOCKED_SLOT'
  | 'KIND_MISMATCH'
  | 'UNKNOWN_SLOT'
  | 'UNKNOWN_TOOL';

export class AttemptError extends Error {
  constructor(
    readonly code: AttemptErrorCode,
    detail: string,
  ) {
    super(`${code}: ${detail}`);
    this.name = 'AttemptError';
  }
}

/** Applies card placements (later placements on the same slot win), then tool uses. Never mutates the level. */
export function applyAttempt(level: Level, attempt: Attempt): Network {
  let net = structuredClone(level.network);
  const used = new Set<string>();

  for (const { card: cardId, slot } of attempt.placements) {
    const card = level.hand.find((c) => c.id === cardId);
    if (!card) throw new AttemptError('UNKNOWN_CARD', cardId);
    if (used.has(cardId)) throw new AttemptError('CARD_USED_TWICE', cardId);
    used.add(cardId);
    const iface = net.devices.find((d) => d.id === slot.device)?.interfaces.find((i) => i.id === slot.iface);
    if (!iface) throw new AttemptError('UNKNOWN_SLOT', `${slot.device}:${slot.iface}`);
    if (level.lockedSlots.some((l) => l.device === slot.device && l.iface === slot.iface && l.field === slot.field)) {
      throw new AttemptError('LOCKED_SLOT', `${slot.device}:${slot.iface}:${slot.field}`);
    }
    if (card.kind !== slot.field) throw new AttemptError('KIND_MISMATCH', `${card.kind} → ${slot.field}`);
    if (slot.field === 'dhcp') iface.dhcp = card.value === 'on';
    else iface[slot.field] = card.value;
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

export function moveCount(attempt: Attempt): number {
  return attempt.placements.length + attempt.tools.length;
}
