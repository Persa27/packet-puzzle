import { initialEntries, pasteOctets, setOctet } from '../game/state';
import type { SlotRef } from '../sim/types';
import { PRICES } from './balance';
import { incomePerSecond, reachability, type Reach } from './reach';
import { areaNeighbours, areaOf } from './scene';
import type { Progress, World } from './schema';
import { WEAPONS, weaponFor, type WeaponId } from './weapons';

export type GameEvent =
  | { kind: 'opened'; device: string; points: number }
  | { kind: 'revealed'; area: string }
  | { kind: 'gimmick'; device: string };

export function initialProgress(world: World): Progress {
  const home = areaOf(world, world.origin);
  const revealed = home ? [home, ...areaNeighbours(world, home)] : [];
  return {
    version: 1,
    points: 0,
    weapons: [],
    entries: initialEntries(world.inputs),
    opened: [],
    revealed,
    triggered: [],
    powered: [],
    origins: [world.origin],
    introsSeen: [],
    endingSeen: false,
  };
}

const MAX_ROUNDS = 10;

/**
 * Brings progress up to date with the network: pays the bonus for every newly reached device, reveals the
 * areas next to it, and fires gimmicks — again and again until nothing changes, so a gimmick that opens
 * the way to more devices pays those too.
 */
export function settle(world: World, start: Progress): { progress: Progress; events: GameEvent[]; reach: Map<string, Reach> } {
  let p = start;
  const events: GameEvent[] = [];
  let reach = reachability(world, p);
  for (let round = 0; round < MAX_ROUNDS; round++) {
    let changed = false;
    for (const r of reach.values()) {
      if (!r.ok || p.opened.includes(r.device)) continue;
      p = { ...p, opened: [...p.opened, r.device], points: p.points + r.points };
      events.push({ kind: 'opened', device: r.device, points: r.points });
      const area = areaOf(world, r.device);
      for (const next of area ? areaNeighbours(world, area) : []) {
        if (p.revealed.includes(next)) continue;
        p = { ...p, revealed: [...p.revealed, next] };
        events.push({ kind: 'revealed', area: next });
        changed = true;
      }
    }
    for (const g of world.gimmicks) {
      if (!p.opened.includes(g.when) || p.triggered.includes(g.when)) continue;
      p = { ...p, triggered: [...p.triggered, g.when] };
      if (g.effect.kind === 'powerOn') p = { ...p, powered: [...new Set([...p.powered, ...g.effect.devices])] };
      else if (!p.origins.includes(g.when)) p = { ...p, origins: [...p.origins, g.when] };
      events.push({ kind: 'gimmick', device: g.when });
      changed = true;
    }
    if (!changed) break;
    reach = reachability(world, p);
  }
  return { progress: p, events, reach };
}

export type BuyResult = { ok: true; progress: Progress } | { ok: false; reason: 'OWNED' | 'ORDER' | 'POINTS' };

export function buy(_world: World, p: Progress, weapon: WeaponId): BuyResult {
  if (p.weapons.includes(weapon)) return { ok: false, reason: 'OWNED' };
  const previous = WEAPONS[WEAPONS.indexOf(weapon) - 1];
  if (previous && !p.weapons.includes(previous)) return { ok: false, reason: 'ORDER' };
  const price = PRICES[weapon];
  if (p.points < price) return { ok: false, reason: 'POINTS' };
  return { ok: true, progress: { ...p, points: p.points - price, weapons: [...p.weapons, weapon] } };
}

const owned = (p: Progress, slot: SlotRef) => {
  const w = weaponFor(slot.field);
  return w === null || p.weapons.includes(w);
};

/** Types into one box. Fields whose weapon is not owned are left alone (the same object is returned). */
export function typeOctet(world: World, p: Progress, slot: SlotRef, index: number, text: string): Progress {
  return owned(p, slot) ? setOctet(world.inputs, p, slot, index, text) : p;
}

export function pasteInto(world: World, p: Progress, slot: SlotRef, index: number, text: string): Progress {
  return owned(p, slot) ? pasteOctets(world.inputs, p, slot, index, text) : p;
}

export function addIncome(p: Progress, reach: Map<string, Reach>, seconds: number): Progress {
  const gain = incomePerSecond(reach) * seconds;
  return gain === 0 ? p : { ...p, points: p.points + gain };
}
