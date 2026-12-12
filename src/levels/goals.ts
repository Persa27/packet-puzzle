import { simulate } from '../sim/simulate';
import type { Network, SimResult } from '../sim/types';
import { AttemptError, applyAttempt, energyUsed } from './apply';
import type { Attempt, Goal, Level } from './schema';

export interface GoalResult {
  goal: Goal;
  result: SimResult;
  met: boolean;
}

export function evaluateGoals(net: Network, goals: Goal[]): GoalResult[] {
  return goals.map((goal) => {
    const result = simulate(net, goal.flow);
    const passesVia =
      goal.via === undefined || result.trace.some((h) => h.direction === 'request' && h.device === goal.via);
    const met = goal.expect === 'reach' ? result.ok && passesVia : !result.ok;
    return { goal, result, met };
  });
}

export function isCleared(level: Level, attempt: Attempt): boolean {
  let net: Network;
  try {
    net = applyAttempt(level, attempt);
  } catch (e) {
    if (e instanceof AttemptError) return false;
    throw e;
  }
  if (level.energy !== undefined && energyUsed(level, attempt) > level.energy) return false;
  return evaluateGoals(net, level.goals).every((g) => g.met);
}
