import { world as mvp } from '../../src/world/map';
import { initialProgress, settle, typeOctet } from '../../src/world/progress';
import type { Progress, Step, World } from '../../src/world/schema';

/** Plays steps of a world (the MVP map by default) from the start, settling after each. */
export function replay(steps: Step[] = mvp.solution, world: World = mvp): Progress {
  let p = settle(world, initialProgress(world)).progress;
  for (const step of steps) {
    step.input.octets.forEach((o, i) => (p = typeOctet(world, p, step.input.slot, i, o === null ? '' : String(o))));
    p = settle(world, p).progress;
  }
  return p;
}
