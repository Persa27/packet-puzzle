import { initialEntries, pasteOctets, setOctet } from '../game/state';
import type { SlotRef } from '../sim/types';
import { reachability, type Reach } from './reach';
import { areaNeighbours, areaOf } from './scene';
import type { Progress, World } from './schema';
import { weaponFor, type WeaponId } from './weapons';

export type GameEvent =
  | { kind: 'opened'; device: string }
  | { kind: 'weapon'; weapon: WeaponId }
  | { kind: 'revealed'; area: string }
  | { kind: 'gimmick'; device: string };

export function initialProgress(world: World): Progress {
  const home = areaOf(world, world.origin);
  const revealed = home ? [home, ...areaNeighbours(world, home)] : [];
  return {
    version: 1,
    weapons: [...(world.startWeapons ?? [])],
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
 * Brings progress up to date with the network: marks every newly reached device, reveals the areas next
 * to it, hands over the weapons it has earned and fires gimmicks — again and again until nothing changes,
 * so a weapon or gimmick that opens the way to more devices opens those too.
 */
export function settle(world: World, start: Progress): { progress: Progress; events: GameEvent[]; reach: Map<string, Reach> } {
  let p = start;
  const events: GameEvent[] = [];
  let reach = reachability(world, p);
  for (let round = 0; round < MAX_ROUNDS; round++) {
    let changed = false;
    for (const r of reach.values()) {
      if (!r.ok || p.opened.includes(r.device)) continue;
      p = { ...p, opened: [...p.opened, r.device] };
      events.push({ kind: 'opened', device: r.device });
    }
    // Every opened device shows the areas beside it, also those a newer map added after a save was made.
    const openedAreas = new Set(p.opened.map((d) => areaOf(world, d)).filter((a): a is string => a !== undefined));
    for (const area of openedAreas) {
      for (const next of areaNeighbours(world, area)) {
        if (p.revealed.includes(next)) continue;
        p = { ...p, revealed: [...p.revealed, next] };
        events.push({ kind: 'revealed', area: next });
        changed = true;
      }
    }
    for (const r of world.rewards) {
      if (p.weapons.includes(r.weapon) || !r.after.every((d) => p.opened.includes(d))) continue;
      p = { ...p, weapons: [...p.weapons, r.weapon] };
      events.push({ kind: 'weapon', weapon: r.weapon });
      changed = true;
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

/** The areas the player has to open: those not already open when the map starts. */
export function puzzleAreas(world: World): World['areas'] {
  const atStart = settle(world, initialProgress(world)).progress.opened;
  return world.areas.filter((a) => !atStart.includes(a.target));
}
