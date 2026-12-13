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
      hostname: z.string().optional(),
      dnsRecords: z.record(z.string(), z.string()).optional(),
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

export const ToolCardSchema = z
  .object({
    id: z.string(),
    tool: z.enum(['pingScan', 'fakeDhcp']),
    cost: z.number().int().nonnegative(),
    pool: z.object({ poolStart: z.string(), poolEnd: z.string(), mask: z.string() }).optional(),
  })
  .refine((t) => t.tool !== 'fakeDhcp' || t.pool !== undefined, { message: 'fakeDhcp requires pool' });

/** One octet: an integer 0-255, or null while blank. */
export const OctetSchema = z.number().int().min(0).max(255).nullable();
const OctetsSchema = z.tuple([OctetSchema, OctetSchema, OctetSchema, OctetSchema]);

/** A field the player types in, octet by octet. Octets outside `editable` are fixed and must be filled. */
export const InputSchema = z
  .object({
    slot: SlotRefSchema.refine((r) => r.field !== 'dhcp', { message: 'dhcp cannot be typed' }),
    initial: OctetsSchema,
    editable: z.array(z.number().int().min(0).max(3)).min(1),
  })
  .refine((i) => i.initial.every((o, idx) => i.editable.includes(idx) || o !== null), { message: 'fixed octets must be filled' });

export const InputValueSchema = z.object({ slot: SlotRefSchema, octets: z.array(OctetSchema).length(4) });
/** `tool` is a ToolCard id, `by` is the device that uses it. */
export const ToolUseSchema = z.object({ tool: z.string(), by: z.string() });
export const AttemptSchema = z.object({ inputs: z.array(InputValueSchema), tools: z.array(ToolUseSchema) });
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
  /** Every slot not listed here is fixed. */
  inputs: z.array(InputSchema),
  tools: z.array(ToolCardSchema),
  energy: z.number().int().nonnegative().optional(),
  goals: z.array(GoalSchema).min(1),
  hints: z.array(HintSchema),
  par: z.number().int().nonnegative(),
  solution: AttemptSchema,
  misconceptions: z.array(AttemptSchema),
  introducesTerms: z.array(z.string()),
});

export type ToolCard = z.infer<typeof ToolCardSchema>;
export type ToolKind = ToolCard['tool'];
export type Octet = z.infer<typeof OctetSchema>;
export type Input = z.infer<typeof InputSchema>;
export type InputValue = z.infer<typeof InputValueSchema>;
export type ToolUse = z.infer<typeof ToolUseSchema>;
export type Attempt = z.infer<typeof AttemptSchema>;
export type Goal = z.infer<typeof GoalSchema>;
export type Hint = z.infer<typeof HintSchema>;
export type Level = z.infer<typeof LevelSchema>;
