import { describe, it, expect } from 'vitest';
import { evaluateGoals, isCleared, resolveFlow } from '../../src/levels/goals';
import type { Network } from '../../src/sim/types';
import { applyAttempt } from '../../src/levels/apply';
import { fixtureLevel } from './fixture';
import { dnsNet } from '../helpers/dnsNet';

const empty = { inputs: [], tools: [] };

describe('evaluateGoals', () => {
  it('reach goal is met when the flow succeeds', () => {
    const level = fixtureLevel();
    const [g] = evaluateGoals(applyAttempt(level, level.solution), level.goals);
    expect(g!.met).toBe(true);
    expect(g!.result.ok).toBe(true);
  });

  it('reach goal with via requires that device in the request trace', () => {
    const level = fixtureLevel();
    const net = applyAttempt(level, level.solution);
    const [g] = evaluateGoals(net, [{ ...level.goals[0]!, via: 'sw' }]);
    expect(g!.result.ok).toBe(true);
    expect(g!.met).toBe(false);
  });

  it('block goal is met when the flow fails', () => {
    const level = fixtureLevel();
    const [g] = evaluateGoals(level.network, [{ ...level.goals[0]!, expect: 'block' }]);
    expect(g!.met).toBe(true);
  });
});

describe('isCleared', () => {
  it('is false initially and true for the solution', () => {
    const level = fixtureLevel();
    expect(isCleared(level, empty)).toBe(false);
    expect(isCleared(level, level.solution)).toBe(true);
  });

  it('is false when energy is exceeded', () => {
    const level = { ...fixtureLevel(), energy: 0 };
    expect(isCleared(level, { ...level.solution, tools: [{ tool: 'scan', by: 'pc1' }] })).toBe(false);
  });

  it('is false for an invalid attempt instead of throwing', () => {
    const level = fixtureLevel();
    expect(isCleared(level, { inputs: [{ slot: { device: 'pc1', iface: 'eth0', field: 'ip' }, octets: [1, 2, 3, 4] }], tools: [] })).toBe(false);
  });
});

describe('resolveFlow', () => {
  const M = '255.255.255.0';
  const net = (pc2Ip?: string): Network => ({
    devices: [
      { id: 'pc1', kind: 'pc', interfaces: [{ id: 'eth0', ip: '192.168.1.10', mask: M }] },
      { id: 'pc2', kind: 'pc', interfaces: [{ id: 'eth0', ...(pc2Ip !== undefined ? { ip: pc2Ip } : {}), mask: M }] },
      { id: 'sw', kind: 'switch', interfaces: [{ id: 'p1' }, { id: 'p2' }] },
    ],
    links: [
      { a: { device: 'pc1', iface: 'eth0' }, b: { device: 'sw', iface: 'p1' } },
      { a: { device: 'pc2', iface: 'eth0' }, b: { device: 'sw', iface: 'p2' } },
    ],
  });
  const flow = { from: 'pc1', to: 'pc2', protocol: 'icmp' as const };

  it('turns a device id into its address', () => {
    expect(resolveFlow(net('192.168.1.20'), flow)).toEqual({ flow: { ...flow, to: '192.168.1.20' } });
  });
  it('fails with DEST_NO_IP when the device has no valid address', () => {
    const expected = {
      failure: { at: 'pc1', reason: 'DEST_NO_IP', layer: 'L3', direction: 'request', slot: { device: 'pc2', iface: 'eth0', field: 'ip' } },
    };
    expect(resolveFlow(net(), flow)).toEqual(expected);
    expect(resolveFlow(net('192.168.1.'), flow)).toEqual(expected);
  });
  it('keeps an IPv4 destination', () => {
    const f = { ...flow, to: '192.168.1.20' };
    expect(resolveFlow(net(), f)).toEqual({ flow: f });
  });
  it('evaluateGoals meets a device-named goal once the device has an address', () => {
    const goal = { flow, expect: 'reach' as const };
    expect(evaluateGoals(net(), [goal])[0]!.met).toBe(false);
    expect(evaluateGoals(net(), [goal])[0]!.result.failure?.reason).toBe('DEST_NO_IP');
    expect(evaluateGoals(net('192.168.1.20'), [goal])[0]!.met).toBe(true);
  });
});

describe('goals by name', () => {
  it('reaches a server by its host name through DNS', () => {
    const [g] = evaluateGoals(dnsNet(), [{ flow: { from: 'pc1', to: 'shop.example', protocol: 'icmp' }, expect: 'reach' }]);
    expect(g!.met).toBe(true);
  });
});
