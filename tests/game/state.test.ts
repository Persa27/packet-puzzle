import { describe, it, expect } from 'vitest';
import { initialState, place, removeFrom, selectCard, handCards, cardAt, toAttempt, dropTarget } from '../../src/game/state';
import { ch2_01 } from '../../src/levels/samples/ch2-01';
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
    const pc1Gw = { device: 'pc1', iface: 'eth0', field: 'gateway' } as const;
    const pc2Gw = { device: 'pc2', iface: 'eth0', field: 'gateway' } as const;
    const level = { ...ch1_01, hand: [...ch1_01.hand, { id: 'gw', kind: 'gateway' as const, value: '192.168.1.1' }] };
    let s = ok(place(level, initialState(level), 'gw', pc1Gw));
    s = ok(place(level, s, 'gw', pc2Gw));
    expect(cardAt(s, pc1Gw)).toBeNull();
    expect(cardAt(s, pc2Gw)).toBe('gw');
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

describe('dropTarget (card dropped on a device)', () => {
  it('picks the empty slot of the card kind', () => {
    expect(dropTarget(ch2_01, initialState(ch2_01), 'gw-router', 'pc1')).toEqual({ device: 'pc1', iface: 'eth0', field: 'gateway' });
  });
  it('replaces a card the player placed there', () => {
    const s = ok(place(ch2_01, initialState(ch2_01), 'gw-self', { device: 'pc1', iface: 'eth0', field: 'gateway' }));
    expect(dropTarget(ch2_01, s, 'gw-router', 'pc1')).toEqual({ device: 'pc1', iface: 'eth0', field: 'gateway' });
  });
  it('never overwrites a value that came with the level', () => {
    expect(dropTarget(ch2_01, initialState(ch2_01), 'gw-self', 'server')).toBeNull();
  });
  it('returns null for locked or slotless devices', () => {
    expect(dropTarget(ch2_01, initialState(ch2_01), 'gw-self', 'r1')).toBeNull();
    expect(dropTarget(ch2_01, initialState(ch2_01), 'gw-self', 'internet')).toBeNull();
  });
});

describe('place guards', () => {
  it('refuses router slots and slots that do not exist', () => {
    const s0 = initialState(ch2_01);
    expect(place(ch2_01, s0, 'gw-router', { device: 'r1', iface: 'wan', field: 'gateway' })).toEqual({ ok: false, reason: 'LOCKED' });
    expect(place(ch2_01, s0, 'gw-router', { device: 'pc1', iface: 'eth9', field: 'gateway' })).toEqual({ ok: false, reason: 'UNKNOWN_SLOT' });
    expect(place(ch2_01, s0, 'gw-router', { device: 'nope', iface: 'eth0', field: 'gateway' })).toEqual({ ok: false, reason: 'UNKNOWN_SLOT' });
  });
});
