import { describe, it, expect } from 'vitest';
import { evaluateGoals, isCleared } from '../../src/levels/goals';
import { applyAttempt } from '../../src/levels/apply';
import { fixtureLevel } from './fixture';

const empty = { placements: [], tools: [] };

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
    expect(isCleared(level, { placements: [{ card: 'nope', slot: { device: 'pc2', iface: 'eth0', field: 'ip' } }], tools: [] })).toBe(false);
  });
});
