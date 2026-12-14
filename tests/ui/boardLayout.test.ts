import { describe, expect, it } from 'vitest';
import { gatewayLinks } from '../../src/game/gateway';
import { layoutBoard, overlaps, planBoard, type LayoutInput } from '../../src/ui/boardLayout';
import { world } from '../../src/world/map';
import { initialProgress, settle, typeOctet } from '../../src/world/progress';
import { visibleScene } from '../../src/world/scene';
import type { Progress } from '../../src/world/schema';
import { replay } from '../world/replay';

const device = (id: string, x: number, y: number) => ({ id, x, y, w: 80, offline: false });

describe('layoutBoard', () => {
  it('puts a bubble on its preferred side when that side is free', () => {
    const input: LayoutInput = { devices: [device('a', 0, 0)], bubbles: [{ id: 'a', w: 200, h: 80 }], portrait: false, gateways: [], areas: [], fog: [] };
    expect(layoutBoard(input).sides.get('a')).toBe('top');
  });

  it('moves a bubble to another side when a device sits where it would go', () => {
    const input: LayoutInput = {
      devices: [device('a', 0, 0), device('b', 0, -120)],
      bubbles: [{ id: 'a', w: 200, h: 80 }],
      portrait: false,
      gateways: [],
      areas: [],
      fog: [],
    };
    expect(layoutBoard(input).sides.get('a')).not.toBe('top');
  });

  it('puts an area name where no bubble or device is', () => {
    const input: LayoutInput = {
      devices: [device('a', 0, 0), device('b', 200, 0)],
      bubbles: [{ id: 'a', w: 200, h: 80 }],
      portrait: false,
      gateways: [],
      areas: [{ name: 'ここ', devices: ['a', 'b'] }],
      fog: [],
    };
    const out = layoutBoard(input);
    const label = out.rects.find((r) => r.kind === 'area')!;
    for (const r of out.rects.filter((x) => x !== label)) expect(overlaps(label.rect, r.rect), r.id).toBe(false);
  });
});

/** Every pair of text boxes on the board, from different things, that overlap. */
function collisions(p: Progress, transpose: boolean): string[] {
  const scene = visibleScene(world, p);
  const entries = p.entries;
  const plan = planBoard({
    scene,
    entries,
    transpose,
    offline: new Set(world.offline.filter((d) => !p.powered.includes(d))),
    gateways: gatewayLinks(scene, entries),
    areas: world.areas.filter((a) => p.revealed.includes(a.id)).map((a) => ({ name: a.name, devices: a.devices })),
    fog: [],
  });
  const out: string[] = [];
  plan.rects.forEach((a, i) =>
    plan.rects.slice(i + 1).forEach((b) => {
      if (a.id !== b.id && overlaps(a.rect, b.rect)) out.push(`${a.kind}:${a.id} x ${b.kind}:${b.id}`);
    }),
  );
  return out;
}

describe('the MVP map has no overlapping text', () => {
  const start = settle(world, initialProgress(world)).progress;
  const end = replay();
  it.each([
    ['at the start, landscape', start, false],
    ['at the start, portrait', start, true],
    ['at the end, landscape', end, false],
    ['at the end, portrait', end, true],
  ] as const)('%s', (_, p, transpose) => {
    expect(collisions(p, transpose)).toEqual([]);
  });
});

describe('nor on the way', () => {
  const prefixes = world.solution.map((_, i) => [`after step ${i + 1}`, replay(world.solution.slice(0, i + 1))] as const);
  const wrong = world.misconceptions.map((m) => {
    let p = replay();
    for (const v of m.inputs) v.octets.forEach((o, i) => (p = typeOctet(world, p, v.slot, i, o === null ? '' : String(o))));
    return [`with the wrong answer for ${m.area}`, p] as const;
  });
  it.each([...prefixes, ...wrong].flatMap(([name, p]) => [[`${name}, landscape`, p, false] as const, [`${name}, portrait`, p, true] as const]))('%s', (_, p, transpose) => {
    expect(collisions(p, transpose)).toEqual([]);
  });
});

describe('on a phone', () => {
  it('does not put the first bubble to type in on the left, where the view cuts it off', () => {
    const p = settle(world, initialProgress(world)).progress;
    const scene = visibleScene(world, p);
    const plan = planBoard({ scene, entries: p.entries, transpose: true, gateways: [], areas: [], fog: [] });
    expect(plan.sides.get('home')).not.toBe('left');
  });
});
