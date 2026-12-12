import type { Level } from './schema';
import { ch1_01 } from './samples/ch1-01';
import { ch2_01 } from './samples/ch2-01';

export * from './schema';
export { applyAttempt, energyUsed, moveCount, AttemptError, type AttemptErrorCode } from './apply';
export { evaluateGoals, isCleared, type GoalResult } from './goals';

/** All playable levels. Plan 5 replaces the samples with the real chapters. */
export const levels: Level[] = [ch1_01, ch2_01];
