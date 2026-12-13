import { describe, it, expect } from 'vitest';
import { packetRun, packetAt, runDuration, LEG_MS, HOLD_MS } from '../../src/game/packet';
import { applyAttempt } from '../../src/levels/apply';
import { simulate } from '../../src/sim/simulate';
import { ch1_01 } from '../../src/levels/samples/ch1-01';
import { ch2_01 } from '../../src/levels/samples/ch2-01';
import type { Attempt, Level } from '../../src/levels/schema';

function run(level: Level, attempt: Attempt) {
  const net = applyAttempt(level, attempt);
  const flow = level.goals[0]!.flow;
  return packetRun(net, simulate(net, flow));
}
const slot = (device: string, field: 'ip' | 'mask' | 'gateway') => ({ device, iface: 'eth0', field });

describe('packetRun', () => {
  it('goes through the switch to pc2 and back when ch1-01 is solved', () => {
    const r = run(ch1_01, {
      placements: [
        { card: 'ip-1-20', slot: slot('pc2', 'ip') },
        { card: 'mask-24', slot: slot('pc2', 'mask') },
      ],
      tools: [],
    });
    expect(r.steps.map((s) => s.device)).toEqual(['pc1', 'sw', 'pc2', 'sw', 'pc1']);
    expect(r.steps.map((s) => s.direction)).toEqual(['request', 'request', 'request', 'reply', 'reply']);
    expect(r.arrivedAt).toBe(2);
    expect(r.failure).toBeUndefined();
  });

  it('stops at pc1 when pc2 has no address', () => {
    const r = run(ch1_01, { placements: [], tools: [] });
    expect(r.steps.map((s) => s.device)).toEqual(['pc1']);
    expect(r.arrivedAt).toBeNull();
    expect(r.failure).toMatchObject({ at: 'pc1', reason: 'HOST_UNREACHABLE' });
  });

  it('crosses the router and the internet to the server and back in ch2-01', () => {
    const r = run(ch2_01, { placements: [{ card: 'gw-router', slot: slot('pc1', 'gateway') }], tools: [] });
    expect(r.steps.map((s) => s.device)).toEqual(['pc1', 'r1', 'internet', 'server', 'internet', 'r1', 'pc1']);
    expect(r.arrivedAt).toBe(3);
  });

  it('stops at pc1 when the gateway is pc1 itself', () => {
    const r = run(ch2_01, { placements: [{ card: 'gw-self', slot: slot('pc1', 'gateway') }], tools: [] });
    expect(r.steps.map((s) => s.device)).toEqual(['pc1']);
    expect(r.failure).toMatchObject({ reason: 'GATEWAY_IS_SELF', slot: slot('pc1', 'gateway') });
  });
});

describe('packetAt', () => {
  const r = { steps: ['a', 'b', 'c'].map((device) => ({ device, direction: 'request' as const })), arrivedAt: 2 };

  it('moves along each leg in LEG_MS', () => {
    expect(packetAt(r, 0)).toEqual({ from: 0, to: 1, f: 0, ended: false });
    expect(packetAt(r, LEG_MS * 1.5)).toEqual({ from: 1, to: 2, f: 0.5, ended: false });
  });
  it('holds at the end, then starts again', () => {
    expect(packetAt(r, LEG_MS * 2 + 10)).toEqual({ from: 2, to: 2, f: 1, ended: true });
    expect(runDuration(r)).toBe(LEG_MS * 2 + HOLD_MS);
    expect(packetAt(r, runDuration(r) + LEG_MS / 2)).toEqual({ from: 0, to: 1, f: 0.5, ended: false });
  });
  it('stays put on a one-step run', () => {
    const one = { steps: [{ device: 'a', direction: 'request' as const }], arrivedAt: null };
    expect(packetAt(one, 123)).toEqual({ from: 0, to: 0, f: 1, ended: true });
  });
});

describe('NAT on the route', () => {
  it('records the address the router rewrites, going out and coming back', () => {
    const r = run(ch2_01, { placements: [{ card: 'gw-router', slot: slot('pc1', 'gateway') }], tools: [] });
    expect(r.steps[1]).toMatchObject({ device: 'r1', nat: { field: 'src', before: '192.168.1.10', after: '203.0.113.2' } });
    expect(r.steps[5]).toMatchObject({ device: 'r1', nat: { field: 'dst', before: '203.0.113.2', after: '192.168.1.10' } });
    expect(r.steps.filter((s) => s.nat)).toHaveLength(2);
  });
});
