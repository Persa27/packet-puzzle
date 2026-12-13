import { describe, it, expect } from 'vitest';
import { initialState, place, removeFrom, selectCard, handCards, cardAt, toAttempt } from '../../src/game/state';
import { ch1_01 } from '../../src/levels/samples/ch1-01';
import type { PlayState } from '../../src/game/state';

const ip = { device: 'pc2', iface: 'eth0', field: 'ip' } as const;
const mask = { device: 'pc2', iface: 'eth0', field: 'mask' } as const;
const pc1Ip = { device: 'pc1', iface: 'eth0', field: 'ip' } as const;

function ok(r: ReturnType<typeof place>): PlayState {
  if (!r.ok) throw new Error(r.reason);
  return r.state;
}

describe('play state', () => {
  it('initialState selects pc2 for ch1-01', () => {
    expect(initialState(ch1_01)).toEqual({ placements: [], selectedCard: null, selectedDevice: 'pc2', sends: 0 });
  });

  it('places a card and removes it from the hand', () => {
    const s = ok(place(ch1_01, selectCard(initialState(ch1_01), 'ip-1-20'), 'ip-1-20', ip));
    expect(cardAt(s, ip)).toBe('ip-1-20');
    expect(handCards(ch1_01, s).map((c) => c.id)).not.toContain('ip-1-20');
    expect(s.selectedCard).toBeNull();
  });

  it('moving a card frees its old slot', () => {
    let s = ok(place(ch1_01, initialState(ch1_01), 'mask-24', mask));
    const other = { device: 'pc2', iface: 'eth0', field: 'mask' } as const;
    s = ok(place(ch1_01, s, 'mask-24', other));
    expect(s.placements).toHaveLength(1);
  });

  it('placing on an occupied slot returns the previous card to the hand', () => {
    let s = ok(place(ch1_01, initialState(ch1_01), 'ip-2-20', ip));
    s = ok(place(ch1_01, s, 'ip-1-20', ip));
    expect(cardAt(s, ip)).toBe('ip-1-20');
    expect(handCards(ch1_01, s).map((c) => c.id)).toContain('ip-2-20');
  });

  it('refuses LOCKED and KIND_MISMATCH without changing state', () => {
    const s0 = initialState(ch1_01);
    expect(place(ch1_01, s0, 'ip-1-20', pc1Ip)).toEqual({ ok: false, reason: 'LOCKED' });
    expect(place(ch1_01, s0, 'mask-24', ip)).toEqual({ ok: false, reason: 'KIND_MISMATCH' });
    expect(place(ch1_01, s0, 'nope', ip)).toEqual({ ok: false, reason: 'UNKNOWN_CARD' });
  });

  it('removeFrom returns the card to the hand', () => {
    const s = removeFrom(ok(place(ch1_01, initialState(ch1_01), 'ip-1-20', ip)), ip);
    expect(cardAt(s, ip)).toBeNull();
    expect(handCards(ch1_01, s)).toHaveLength(ch1_01.hand.length);
  });

  it('selectCard toggles the same card off', () => {
    const s = selectCard(selectCard(initialState(ch1_01), 'ip-1-20'), 'ip-1-20');
    expect(s.selectedCard).toBeNull();
  });

  it('toAttempt has no duplicate cards', () => {
    let s = ok(place(ch1_01, initialState(ch1_01), 'ip-1-20', ip));
    s = ok(place(ch1_01, s, 'ip-1-20', ip));
    s = ok(place(ch1_01, s, 'mask-24', mask));
    const a = toAttempt(s);
    expect(new Set(a.placements.map((p) => p.card)).size).toBe(a.placements.length);
    expect(a.tools).toEqual([]);
  });
});
