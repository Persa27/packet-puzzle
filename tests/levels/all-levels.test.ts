import { describe, it, expect } from 'vitest';
import { levels } from '../../src/levels';
import { LevelSchema } from '../../src/levels/schema';
import { isCleared } from '../../src/levels/goals';
import { moveCount } from '../../src/levels/apply';

describe('level registry', () => {
  it('is not empty', () => {
    expect(levels.length).toBeGreaterThan(0);
  });
  it('has unique ids', () => {
    expect(new Set(levels.map((l) => l.id)).size).toBe(levels.length);
  });
});

describe.each(levels.map((l) => [l.id, l] as const))('level %s', (_id, level) => {
  it('matches LevelSchema', () => {
    expect(LevelSchema.safeParse(level).success).toBe(true);
  });
  it('is not cleared initially', () => {
    expect(isCleared(level, { inputs: [], tools: [] })).toBe(false);
  });
  it('is cleared by its solution', () => {
    expect(isCleared(level, level.solution)).toBe(true);
  });
  it('solution uses par moves', () => {
    expect(moveCount(level, level.solution)).toBe(level.par);
  });
  it('is not cleared by any misconception', () => {
    for (const m of level.misconceptions) expect(isCleared(level, m)).toBe(false);
  });
  it('layout covers every device', () => {
    for (const d of level.network.devices) expect(level.layout[d.id]).toBeDefined();
  });
});
