import { simulate } from '../sim/simulate';
import { parseIPv4 } from '../sim/ip';
import type { Flow, Network, SimFailure, SimResult } from '../sim/types';
import { AttemptError, applyAttempt, energyUsed } from './apply';
import type { Attempt, Goal, Level } from './schema';

export interface GoalResult {
  goal: Goal;
  result: SimResult;
  met: boolean;
}

/** A flow's `to` may name a device; it then means that device's current address. */
export function resolveFlow(net: Network, flow: Flow): { flow: Flow } | { failure: SimFailure } {
  if (parseIPv4(flow.to) !== null) return { flow };
  const device = net.devices.find((d) => d.id === flow.to);
  if (!device) return { flow };
  const ip = device.interfaces.find((i) => i.ip !== undefined && parseIPv4(i.ip) !== null)?.ip;
  if (ip !== undefined) return { flow: { ...flow, to: ip } };
  const iface = device.interfaces[0];
  return {
    failure: {
      at: flow.from,
      layer: 'L3',
      reason: 'DEST_NO_IP',
      direction: 'request',
      ...(iface ? { slot: { device: device.id, iface: iface.id, field: 'ip' as const } } : {}),
    },
  };
}

export function evaluateGoals(net: Network, goals: Goal[]): GoalResult[] {
  return goals.map((goal) => {
    const resolved = resolveFlow(net, goal.flow);
    const result: SimResult = 'flow' in resolved ? simulate(net, resolved.flow) : { ok: false, trace: [], failure: resolved.failure };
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
