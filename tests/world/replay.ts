import { world } from '../../src/world/map';
import { buy, initialProgress, settle, typeOctet } from '../../src/world/progress';
import type { Progress, Step } from '../../src/world/schema';

/** Plays steps of the MVP map from the start, settling after each; bonuses only, no income. */
export function replay(steps: Step[] = world.solution): Progress {
  let p = settle(world, initialProgress(world)).progress;
  for (const step of steps) {
    if ('buy' in step) {
      const r = buy(world, p, step.buy);
      if (!r.ok) throw new Error(`cannot buy ${step.buy}: ${r.reason} with ${p.points} points`);
      p = r.progress;
    } else {
      step.input.octets.forEach((o, i) => (p = typeOctet(world, p, step.input.slot, i, o === null ? '' : String(o))));
    }
    p = settle(world, p).progress;
  }
  return p;
}
