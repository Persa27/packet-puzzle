import { describe, it, expect } from 'vitest';
import { WorldSchema, type Progress } from '../../src/world/schema';
import { areaNeighbours, simNetwork, visibleScene } from '../../src/world/scene';
import { weaponFor } from '../../src/world/weapons';
import { bubbleInfo } from '../../src/game/slots';
import { fixtureWorld } from './fixture';

const world = fixtureWorld();
const gwKey = 'home:eth0:gateway';

function progress(extra: Partial<Progress> = {}): Progress {
  return {
    version: 1,
    weapons: [],
    entries: { [gwKey]: ['192', '168', '1', '1'], 'pc2:eth0:ip': ['192', '168', '', ''] },
    opened: [],
    revealed: ['home'],
    triggered: [],
    powered: [],
    origins: ['home'],
    introsSeen: [],
    endingSeen: false,
    ...extra,
  };
}
const dev = (net: ReturnType<typeof simNetwork>, id: string) => net.devices.find((d) => d.id === id);

describe('world schema', () => {
  it('accepts the fixture', () => {
    expect(WorldSchema.safeParse(world).success).toBe(true);
  });
  it('rejects a device that belongs to no area', () => {
    const bad = { ...world, areas: world.areas.map((a) => (a.id === 'home' ? { ...a, devices: ['home', 'sw1', 'r1'] } : a)) };
    expect(WorldSchema.safeParse(bad).success).toBe(false);
  });
  it('rejects an unknown goal', () => {
    expect(WorldSchema.safeParse({ ...world, goal: 'ghost' }).success).toBe(false);
  });
});

describe('weaponFor', () => {
  it('maps fields to the weapon that unlocks them', () => {
    expect(weaponFor('gateway')).toBe('gateway');
    expect(weaponFor('dns')).toBe('dns');
    expect(weaponFor('ip')).toBeNull();
  });
});

describe('simNetwork', () => {
  it('leaves out a typed gateway until the weapon is owned', () => {
    expect(dev(simNetwork(world, progress()), 'home')!.interfaces[0]!.gateway).toBeUndefined();
    expect(dev(simNetwork(world, progress({ weapons: ['gateway'] })), 'home')!.interfaces[0]!.gateway).toBe('192.168.1.1');
  });
  it('writes typed addresses and leaves half-typed ones unset', () => {
    expect(dev(simNetwork(world, progress()), 'pc2')!.interfaces[0]!.ip).toBeUndefined();
    const p = progress({ entries: { ...progress().entries, 'pc2:eth0:ip': ['192', '168', '1', '20'] } });
    expect(dev(simNetwork(world, p), 'pc2')!.interfaces[0]!.ip).toBe('192.168.1.20');
  });
  it('has offline devices only once they are powered', () => {
    expect(dev(simNetwork(world, progress()), 'far')).toBeUndefined();
    expect(simNetwork(world, progress()).links.some((l) => l.a.device === 'far' || l.b.device === 'far')).toBe(false);
    expect(dev(simNetwork(world, progress({ powered: ['far'] })), 'far')).toBeDefined();
  });
});

describe('visibleScene', () => {
  it('shows only revealed areas and owned inputs', () => {
    const scene = visibleScene(world, progress());
    expect(scene.network.devices.map((d) => d.id).sort()).toEqual(['home', 'pc2', 'r1', 'sw1']);
    expect(scene.inputs.map((i) => i.slot.field)).toEqual(['ip']);
    expect(visibleScene(world, progress({ weapons: ['gateway'] })).inputs.map((i) => i.slot.field)).toEqual(['gateway', 'ip']);
  });
  it('keeps links only between visible devices', () => {
    const scene = visibleScene(world, progress());
    expect(scene.network.links).toHaveLength(3);
  });
});

describe('areaNeighbours', () => {
  it('lists the areas joined by a link', () => {
    expect(areaNeighbours(world, 'home').sort()).toEqual(['admin', 'next']);
  });
});

describe('the bubbles of a scene', () => {
  const gatewayLines = (p: Progress) =>
    bubbleInfo(visibleScene(world, p), p.entries, 'pc2').flatMap((b) => b.lines.filter((l) => l.slot.field === 'gateway'));

  it('leave out an empty gateway until the player can set gateways', () => {
    expect(gatewayLines(progress())).toEqual([]);
  });

  it('show an empty gateway once the player can set gateways, so the gap is seen', () => {
    expect(gatewayLines(progress({ weapons: ['gateway'] }))).toHaveLength(1);
  });
});
