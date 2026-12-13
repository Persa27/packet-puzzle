import { describe, expect, it } from 'vitest';
import { ja } from '../../src/i18n/ja';
import { world } from '../../src/world/map';
import { buy, initialProgress, settle, typeOctet } from '../../src/world/progress';
import { WorldSchema, type Progress, type Step } from '../../src/world/schema';
import type { WeaponId } from '../../src/world/weapons';

function apply(p: Progress, step: Step): Progress {
  if ('buy' in step) {
    const r = buy(world, p, step.buy);
    if (!r.ok) throw new Error(`cannot buy ${step.buy}: ${r.reason} with ${p.points} points`);
    return settle(world, r.progress).progress;
  }
  let q = p;
  step.input.octets.forEach((o, i) => (q = typeOctet(world, q, step.input.slot, i, o === null ? '' : String(o))));
  return settle(world, q).progress;
}

const replay = (steps: Step[]) => steps.reduce(apply, settle(world, initialProgress(world)).progress);

describe('the MVP map', () => {
  it('is a valid world', () => {
    expect(WorldSchema.safeParse(world).success).toBe(true);
  });

  it('can be played through with opening bonuses alone', () => {
    expect(replay(world.solution).opened).toContain(world.goal);
  });

  it('opens no area puzzle by itself', () => {
    const p = settle(world, initialProgress(world)).progress;
    for (const a of world.areas) expect(p.opened, a.id).not.toContain(a.target);
  });

  it.each(['gateway', 'dns'] as WeaponId[])('keeps the areas that need %s shut without it', (weapon) => {
    const at = world.solution.findIndex((s) => 'buy' in s && s.buy === weapon);
    const steps = world.solution.filter((s, i) => !('buy' in s) || i < at);
    const p = replay(steps);
    for (const a of world.areas.filter((x) => x.requires === weapon)) {
      for (const d of a.devices) expect(p.opened, `${a.id}/${d}`).not.toContain(d);
    }
  });

  it.each(world.misconceptions.map((m) => [m.area, m] as const))('a wrong answer in %s does not reach its target', (_, m) => {
    let p = replay(world.solution);
    for (const v of m.inputs) v.octets.forEach((o, i) => (p = typeOctet(world, p, v.slot, i, o === null ? '' : String(o))));
    const target = world.areas.find((a) => a.id === m.area)!.target;
    expect(settle(world, p).reach.get(target)?.ok).toBe(false);
  });

  it('has a name and hints for every area, and text for weapons and the ending', () => {
    for (const a of world.areas) {
      for (const key of [a.name, a.hint.where, a.hint.concept, a.hint.action]) expect(ja[key], key).toBeTruthy();
    }
    for (const key of ['weapon.gateway', 'weapon.dns', 'intro.gateway', 'intro.dns', 'ending.title', 'ending.body']) expect(ja[key], key).toBeTruthy();
  });
});
