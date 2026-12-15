import { initialEntries } from '../game/state';
import { initialProgress } from './progress';
import { ProgressSchema, type Progress, type World } from './schema';

export const SAVE_KEY = 'hello-packet.save';

/** Each stage keeps its own save. */
export const stageSaveKey = (stage: string) => `${SAVE_KEY}.stage${stage}`;

export function saveProgress(p: Progress, key = SAVE_KEY): void {
  try {
    localStorage.setItem(key, JSON.stringify(p));
  } catch {
    // quota or privacy mode: play on without saving
  }
}

/** The saved progress, or a fresh start when there is none or it cannot be read. */
export function loadProgress(world: World, key = SAVE_KEY): Progress {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return initialProgress(world);
    const parsed = ProgressSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return initialProgress(world);
    const fresh = initialEntries(world.inputs);
    const entries = Object.fromEntries(Object.keys(fresh).map((k) => [k, parsed.data.entries[k] ?? fresh[k]!]));
    return { ...parsed.data, entries };
  } catch {
    return initialProgress(world);
  }
}

export function clearProgress(key = SAVE_KEY): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // nothing to clear
  }
}
