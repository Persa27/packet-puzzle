import { z } from 'zod';
import type { Flow, Network, SlotRef } from '../sim/types';

const ProtocolSchema = z.enum(['icmp', 'http', 'https', 'ftp', 'ssh', 'dns']);
const SlotFieldSchema = z.enum(['ip', 'mask', 'gateway', 'dns', 'dhcp']);

const InterfaceSchema = z.object({
  id: z.string(),
  ip: z.string().optional(),
  mask: z.string().optional(),
  gateway: z.string().optional(),
  dns: z.string().optional(),
  metric: z.number().optional(),
  dhcp: z.boolean().optional(),
});

const LinkEndSchema = z.object({ device: z.string(), iface: z.string() });

export const NetworkSchema: z.ZodType<Network> = z.object({
  devices: z.array(
    z.object({
      id: z.string(),
      kind: z.enum(['pc', 'server', 'router', 'switch', 'internet', 'camera']),
      interfaces: z.array(InterfaceSchema),
      routes: z.array(z.object({ dest: z.string(), mask: z.string(), via: z.string(), metric: z.number().optional() })).optional(),
      forwarding: z.boolean().optional(),
      dhcpServer: z
        .object({
          iface: z.string(),
          poolStart: z.string(),
          poolEnd: z.string(),
          mask: z.string(),
          gateway: z.string(),
          dns: z.string().optional(),
          fast: z.boolean().optional(),
        })
        .optional(),
      nat: z.object({ inside: z.array(z.string()), outside: z.string() }).optional(),
      services: z.array(z.object({ protocol: ProtocolSchema, port: z.number() })).optional(),
    }),
  ),
  links: z.array(z.object({ a: LinkEndSchema, b: LinkEndSchema })),
});

export const SlotRefSchema: z.ZodType<SlotRef> = z.object({ device: z.string(), iface: z.string(), field: SlotFieldSchema });

export const FlowSchema: z.ZodType<Flow> = z.object({
  from: z.string(),
  to: z.string(),
  protocol: ProtocolSchema,
  port: z.number().optional(),
});

/** A setting card. A dhcp card's value is 'on'. */
export const CardSchema = z.object({ id: z.string(), kind: SlotFieldSchema, value: z.string() });

export const ToolCardSchema = z
  .object({
    id: z.string(),
    tool: z.enum(['pingScan', 'fakeDhcp']),
    cost: z.number().int().nonnegative(),
    pool: z.object({ poolStart: z.string(), poolEnd: z.string(), mask: z.string() }).optional(),
  })
  .refine((t) => t.tool !== 'fakeDhcp' || t.pool !== undefined, { message: 'fakeDhcp requires pool' });

export const PlacementSchema = z.object({ card: z.string(), slot: SlotRefSchema });
/** `tool` is a ToolCard id, `by` is the device that uses it. */
export const ToolUseSchema = z.object({ tool: z.string(), by: z.string() });
export const AttemptSchema = z.object({ placements: z.array(PlacementSchema), tools: z.array(ToolUseSchema) });
export const GoalSchema = z.object({ flow: FlowSchema, expect: z.enum(['reach', 'block']), via: z.string().optional() });
/** i18n keys for the three hint tiers. */
export const HintSchema = z.object({ where: z.string(), concept: z.string(), action: z.string() });

export const LevelSchema = z.object({
  id: z.string(),
  chapter: z.number().int().nonnegative(),
  mode: z.enum(['attack', 'defense']),
  /** i18n key */
  title: z.string(),
  network: NetworkSchema,
  layout: z.record(z.string(), z.object({ x: z.number(), y: z.number() })),
  lockedSlots: z.array(SlotRefSchema),
  hand: z.array(CardSchema),
  tools: z.array(ToolCardSchema),
  energy: z.number().int().nonnegative().optional(),
  goals: z.array(GoalSchema).min(1),
  hints: z.array(HintSchema),
  par: z.number().int().nonnegative(),
  solution: AttemptSchema,
  misconceptions: z.array(AttemptSchema),
  introducesTerms: z.array(z.string()),
});

export type Card = z.infer<typeof CardSchema>;
export type ToolCard = z.infer<typeof ToolCardSchema>;
export type ToolKind = ToolCard['tool'];
export type Placement = z.infer<typeof PlacementSchema>;
export type ToolUse = z.infer<typeof ToolUseSchema>;
export type Attempt = z.infer<typeof AttemptSchema>;
export type Goal = z.infer<typeof GoalSchema>;
export type Hint = z.infer<typeof HintSchema>;
export type Level = z.infer<typeof LevelSchema>;
