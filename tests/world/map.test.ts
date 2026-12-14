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

  it('tells a DNS address that is not a DNS server apart from one that cannot be reached', () => {
    let p = replay();
    const dns = world.misconceptions.find((m) => m.area === 'names')!.inputs[0]!;
    dns.octets.forEach((o, i) => (p = typeOctet(world, p, dns.slot, i, String(o))));
    expect(settle(world, p).reach.get('shop')?.result.failure?.reason).toBe('NOT_DNS_SERVER');
  });

  it('names servers only under domains reserved for examples (RFC 2606)', () => {
    const names = world.network.devices.flatMap((d) => [d.hostname, ...Object.keys(d.dnsRecords ?? {})]).filter(Boolean) as string[];
    expect(names.length).toBeGreaterThan(0);
    for (const n of names) expect(n, n).toMatch(/\.(example|test)$/);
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

describe('chapter 1 twists', () => {
  const type = (p: ReturnType<typeof replay>, device: string, field: 'ip' | 'mask', octets: number[]) => {
    const slot = world.inputs.find((i) => i.slot.device === device && i.slot.field === field)!.slot;
    octets.forEach((o, i) => (p = typeOctet(world, p, slot, i, String(o))));
    return settle(world, p);
  };

  it('asks for the tablet\'s mask, which starts too narrow to see the home PC', () => {
    const input = world.inputs.find((i) => i.slot.device === 'tablet' && i.slot.field === 'mask');
    expect(input?.initial).toEqual([255, 255, 255, 240]);
    const firstTwo = replay(world.solution.slice(0, 2));
    expect(firstTwo.revealed).toContain('study');
    const r = settle(world, firstTwo).reach.get('tablet')!;
    expect(r.ok).toBe(false);
    expect(r.result.failure).toMatchObject({ reason: 'MASK_SPLITS_NEIGHBOR', slot: { device: 'tablet', field: 'mask' } });
    expect(type(firstTwo, 'tablet', 'mask', [255, 255, 255, 0]).reach.get('tablet')?.ok).toBe(true);
  });

  it('splits the next town in two, so "the first three numbers match" is not enough for PC4', () => {
    const before = replay(world.solution.filter((s) => s.input.slot.device !== 'pc4'));
    expect(before.revealed).toContain('apartment');
    expect(type(before, 'pc4', 'ip', [192, 168, 2, 30]).reach.get('pc4')?.ok).toBe(false);
    expect(type(before, 'pc4', 'ip', [192, 168, 2, 129]).reach.get('pc4')?.ok).toBe(false);
    expect(type(before, 'pc4', 'ip', [192, 168, 2, 130]).reach.get('pc4')?.ok).toBe(true);
  });
});

