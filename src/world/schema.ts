import { z } from 'zod';
import { HintSchema, InputSchema, InputValueSchema, NetworkSchema } from '../levels/schema';
import { WEAPONS } from './weapons';

const WeaponSchema = z.enum(WEAPONS);

export const AreaSchema = z.object({
  id: z.string(),
  /** i18n key */
  name: z.string(),
  devices: z.array(z.string()).min(1),
  /** the device this area's puzzle opens */
  target: z.string(),
  /** the weapon needed to reach this area */
  requires: WeaponSchema.optional(),
  hint: HintSchema,
});

export const GimmickSchema = z.object({
  /** fires the first time this device is reached */
  when: z.string(),
  effect: z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('powerOn'), devices: z.array(z.string()) }),
    z.object({ kind: z.literal('origin') }),
  ]),
});

/** A weapon handed over once every listed device has been reached. */
export const RewardSchema = z.object({ weapon: WeaponSchema, after: z.array(z.string()).min(1) });

export const StepSchema = z.object({ input: InputValueSchema });

export const WorldSchema = z
  .object({
    network: NetworkSchema,
    layout: z.record(z.string(), z.object({ x: z.number(), y: z.number() })),
    areas: z.array(AreaSchema).min(1),
    origin: z.string(),
    /** settings the player can use from the start */
    startWeapons: z.array(WeaponSchema).optional(),
    offline: z.array(z.string()),
    inputs: z.array(InputSchema),
    gimmicks: z.array(GimmickSchema),
    rewards: z.array(RewardSchema),
    goal: z.string(),
    /** the intended way through, replayed by the map tests */
    solution: z.array(StepSchema),
    /** wrong answers that must not reach an area's target */
    misconceptions: z.array(z.object({ area: z.string(), inputs: z.array(InputValueSchema) })),
  })
  .superRefine((w, ctx) => {
    const ids = new Set(w.network.devices.map((d) => d.id));
    for (const id of ids) {
      const n = w.areas.filter((a) => a.devices.includes(id)).length;
      if (n !== 1) ctx.addIssue({ code: 'custom', message: `${id} is in ${n} areas` });
    }
    const known = (id: string, what: string) => {
      if (!ids.has(id)) ctx.addIssue({ code: 'custom', message: `unknown ${what}: ${id}` });
    };
    known(w.origin, 'origin');
    known(w.goal, 'goal');
    for (const a of w.areas) {
      known(a.target, 'target');
      a.devices.forEach((d) => known(d, 'area device'));
    }
    w.offline.forEach((d) => known(d, 'offline device'));
    w.gimmicks.forEach((g) => known(g.when, 'gimmick device'));
    w.rewards.forEach((r) => r.after.forEach((d) => known(d, 'reward device')));
  });

export const ProgressSchema = z.object({
  version: z.literal(1),
  weapons: z.array(WeaponSchema),
  entries: z.record(z.string(), z.array(z.string()).length(4)),
  /** devices reached at least once */
  opened: z.array(z.string()),
  revealed: z.array(z.string()),
  /** gimmicks that have fired, by their `when` device */
  triggered: z.array(z.string()),
  powered: z.array(z.string()),
  origins: z.array(z.string()),
  introsSeen: z.array(z.string()),
  endingSeen: z.boolean(),
});

export type Area = z.infer<typeof AreaSchema>;
export type Gimmick = z.infer<typeof GimmickSchema>;
export type Reward = z.infer<typeof RewardSchema>;
export type Step = z.infer<typeof StepSchema>;
export type World = z.infer<typeof WorldSchema>;
export type Progress = z.infer<typeof ProgressSchema>;
