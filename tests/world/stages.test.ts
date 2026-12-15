import { describe, expect, it } from 'vitest';
import { ja } from '../../src/i18n/ja';
import { initialProgress, puzzleAreas, settle, typeOctet } from '../../src/world/progress';
import { WorldSchema } from '../../src/world/schema';
import { startFocus } from '../../src/world/scene';
import { STAGES, stageById } from '../../src/world/stages';
import { replay } from './replay';

describe('the stages', () => {
  it('are numbered in order, each with a title and a lead line', () => {
    expect(STAGES.map((s) => s.id)).toEqual(['1', '2', '3']);
    for (const s of STAGES) {
      expect(ja[s.title], s.title).toBeTruthy();
      expect(ja[s.lead], s.lead).toBeTruthy();
      expect(ja[s.clear], s.clear).toBeTruthy();
    }
    expect(stageById('2')?.id).toBe('2');
    expect(stageById('9')).toBeUndefined();
  });

  describe.each(STAGES.map((s) => [s.id, s] as const))('stage %s', (_, stage) => {
    const world = stage.world;

    it('is a valid world with no device left without a link', () => {
      expect(WorldSchema.safeParse(world).success).toBe(true);
      const linked = new Set(world.network.links.flatMap((l) => [l.a.device, l.b.device]));
      for (const d of world.network.devices) expect(linked.has(d.id), d.id).toBe(true);
    });

    it('is cleared by its solution: every area opens', () => {
      const p = replay(world.solution, world);
      for (const a of world.areas) expect(p.opened, a.id).toContain(a.target);
    });

    it('is not cleared at the start', () => {
      const p = settle(world, initialProgress(world)).progress;
      expect(world.areas.some((a) => !p.opened.includes(a.target))).toBe(true);
      expect(p.opened).not.toContain(world.goal);
    });

    it('gives every area a name and hints', () => {
      for (const a of world.areas) for (const key of [a.name, a.hint.where, a.hint.concept, a.hint.action]) expect(ja[key], key).toBeTruthy();
    });

    it.each(world.misconceptions.map((m) => [m.area, m] as const))('a wrong answer in %s does not reach its target', (_, m) => {
      let p = replay(world.solution, world);
      for (const v of m.inputs) v.octets.forEach((o, i) => (p = typeOctet(world, p, v.slot, i, o === null ? '' : String(o))));
      const target = world.areas.find((a) => a.id === m.area)!.target;
      expect(settle(world, p).reach.get(target)?.ok).toBe(false);
    });
  });

  it('starts with the settings each stage is about', () => {
    expect(initialProgress(stageById('1')!.world).weapons).toEqual([]);
    expect(initialProgress(stageById('2')!.world).weapons).toEqual(['gateway']);
    expect(initialProgress(stageById('3')!.world).weapons).toEqual(['gateway', 'dns']);
  });

  it('covers every puzzle of the first chapter once', () => {
    const slots = STAGES.flatMap((s) => s.world.inputs.filter((i) => i.editable.length > 0).map((i) => `${i.slot.device}:${i.slot.field}`));
    expect(slots.sort()).toEqual(['admin:ip', 'home:dns', 'home:gateway', 'pc2:ip', 'pc3:gateway', 'pc4:ip', 'printer:ip', 'tablet:mask']);
  });
});

describe('counting a stage\'s areas', () => {
  it('leaves out an area that is open from the start', () => {
    expect(puzzleAreas(stageById('1')!.world).map((a) => a.id)).toEqual(['home', 'back', 'study']);
    expect(puzzleAreas(stageById('2')!.world).map((a) => a.id)).toEqual(['town', 'apartment']);
    expect(puzzleAreas(stageById('3')!.world).map((a) => a.id)).toEqual(['admin', 'net', 'names', 'oz']);
  });
});

describe('where the view starts', () => {
  it('is the first area left to open, so the device to set is on screen', () => {
    const at = (id: string) => {
      const w = stageById(id)!.world;
      return startFocus(w, settle(w, initialProgress(w)).progress);
    };
    expect(at('1')).toBe('home');
    expect(at('2')).toBe('town');
    expect(at('3')).toBe('admin');
  });
});
