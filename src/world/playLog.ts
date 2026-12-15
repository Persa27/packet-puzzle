import { z } from 'zod';
import { t } from '../i18n';
import type { World } from './schema';

/**
 * A record of one play, kept only in this browser, for playtests (design 7.3): when each area opened,
 * how far its hints went and how the guess before the answer went. It holds nothing about the player,
 * and leaves the device only when the player writes it out themselves.
 */
export const LOG_KEY = 'hello-packet.log';

/** A break longer than this counts as this much play: the log measures time spent playing, not waiting. */
const MAX_GAP_MS = 120_000;

const EntrySchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('opened'), device: z.string() }),
  z.object({ kind: z.literal('hint'), area: z.string(), step: z.number() }),
  z.object({ kind: z.literal('guess'), area: z.string(), result: z.enum(['right', 'wrong', 'skipped']) }),
]);
export type LogEntry = z.infer<typeof EntrySchema>;

const LogSchema = z.object({
  version: z.literal(1),
  /** when play started, in ms since the epoch; never written out */
  startedAt: z.number(),
  /** each entry with `at`, its ms since play started */
  events: z.array(z.intersection(z.object({ at: z.number() }), EntrySchema)),
});
export type PlayLog = z.infer<typeof LogSchema>;

export function emptyLog(now: number): PlayLog {
  return { version: 1, startedAt: now, events: [] };
}

export function appendLog(log: PlayLog, entry: LogEntry, now: number): PlayLog {
  return { ...log, events: [...log.events, { at: Math.max(0, now - log.startedAt), ...entry }] };
}

export function loadLog(now: number, key = LOG_KEY): PlayLog {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw === null ? null : LogSchema.safeParse(JSON.parse(raw));
    return parsed?.success ? parsed.data : emptyLog(now);
  } catch {
    return emptyLog(now);
  }
}

export function saveLog(log: PlayLog, key = LOG_KEY): void {
  try {
    localStorage.setItem(key, JSON.stringify(log));
  } catch {
    // quota or privacy mode: play on without a log
  }
}

export function clearLog(key = LOG_KEY): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // nothing to clear
  }
}

export interface AreaSummary {
  area: string;
  name: string;
  /** active seconds from the start until the area's target opened, or null if it has not */
  openedAtSec: number | null;
  /** the furthest hint step opened, 0 to 3 */
  hintSteps: number;
  guess: 'right' | 'wrong' | 'skipped' | null;
}

export interface Summary {
  version: 1;
  /** seconds of play, breaks longer than two minutes counted as two minutes */
  activeSec: number;
  areas: AreaSummary[];
}

/** One line per area of how the play went, from the log alone. */
export function summarize(world: World, log: PlayLog): Summary {
  // Active time at each event: the gaps between events, each capped.
  let active = 0;
  let last = 0;
  const activeAt = log.events.map((e) => {
    active += Math.min(MAX_GAP_MS, e.at - last);
    last = e.at;
    return active;
  });
  const areas = world.areas.map((a): AreaSummary => {
    const opened = log.events.findIndex((e) => e.kind === 'opened' && e.device === a.target);
    const steps = log.events.flatMap((e) => (e.kind === 'hint' && e.area === a.id ? [e.step] : []));
    const guess = [...log.events].reverse().find((e) => e.kind === 'guess' && e.area === a.id);
    return {
      area: a.id,
      name: t(a.name),
      openedAtSec: opened < 0 ? null : Math.round(activeAt[opened]! / 1000),
      hintSteps: Math.max(0, ...steps),
      guess: guess?.kind === 'guess' ? guess.result : null,
    };
  });
  return { version: 1, activeSec: Math.round(active / 1000), areas };
}
