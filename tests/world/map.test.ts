import { describe, expect, it } from 'vitest';
import { ja } from '../../src/i18n/ja';
import { world } from '../../src/world/map';
import { initialProgress, settle, typeOctet } from '../../src/world/progress';
import { WorldSchema } from '../../src/world/schema';
import type { WeaponId } from '../../src/world/weapons';
import { replay } from './replay';

describe('the MVP map', () => {
  it('is a valid world', () => {
    expect(WorldSchema.safeParse(world).success).toBe(true);
  });

  it('can be played through, the weapons arriving on their own', () => {
    const p = replay();
    expect(p.opened).toContain(world.goal);
    expect(p.weapons).toEqual(['gateway', 'dns']);
  });

  it('hands over the gateway for the home LAN and DNS at the internet', () => {
    expect(world.rewards).toEqual([
      { weapon: 'gateway', after: ['pc2', 'printer'] },
      { weapon: 'dns', after: ['internet'] },
    ]);
  });

  it('opens no area puzzle by itself', () => {
    const p = settle(world, initialProgress(world)).progress;
    for (const a of world.areas) expect(p.opened, a.id).not.toContain(a.target);
  });

  it.each(['gateway', 'dns'] as WeaponId[])('keeps the areas that need %s shut without it', (weapon) => {
    const withheld = { ...world, rewards: world.rewards.filter((r) => r.weapon !== weapon) };
    const p = replay(world.solution, withheld);
    expect(p.weapons).not.toContain(weapon);
    for (const a of world.areas.filter((x) => x.requires === weapon)) {
      for (const d of a.devices) expect(p.opened, `${a.id}/${d}`).not.toContain(d);
    }
  });

  it.each(world.misconceptions.map((m) => [m.area, m] as const))('a wrong answer in %s does not reach its target', (_, m) => {
    let p = replay();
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

describe('router labels', () => {
  it('has a Japanese label for every router interface on the map', () => {
    for (const d of world.network.devices.filter((x) => x.kind === 'router')) {
      for (const i of d.interfaces) expect(ja[`iface.${i.id}`], `${d.id}:${i.id}`).toBeTruthy();
    }
  });
});
