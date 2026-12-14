import { describe, it, expect } from 'vitest';
import { reachability } from '../../src/world/reach';
import type { Progress } from '../../src/world/schema';
import { fixtureWorld } from './fixture';

const world = fixtureWorld();

function progress(extra: Partial<Progress> = {}): Progress {
  return {
    version: 1,
    weapons: [],
    entries: { 'home:eth0:gateway': ['192', '168', '', ''], 'pc2:eth0:ip': ['192', '168', '', ''] },
    opened: [],
    revealed: ['home', 'next', 'admin'],
    triggered: [],
    powered: [],
    origins: ['home'],
    introsSeen: [],
    endingSeen: false,
    ...extra,
  };
}
const typed = { 'home:eth0:gateway': ['192', '168', '1', '1'], 'pc2:eth0:ip': ['192', '168', '1', '20'] };

describe('reachability', () => {
  it('reaches the router at the start', () => {
    expect(reachability(world, progress()).get('r1')).toMatchObject({ ok: true, origin: 'home' });
  });
  it('reaches pc2 once its address is typed', () => {
    expect(reachability(world, progress()).get('pc2')).toMatchObject({ ok: false, result: { failure: { reason: 'DEST_NO_IP' } } });
    expect(reachability(world, progress({ entries: typed })).get('pc2')).toMatchObject({ ok: true });
  });
  it('needs the gateway weapon to cross the router', () => {
    expect(reachability(world, progress({ entries: typed })).get('pc3')).toMatchObject({ ok: false, result: { failure: { reason: 'NO_GATEWAY' } } });
    expect(reachability(world, progress({ entries: typed, weapons: ['gateway'] })).get('pc3')).toMatchObject({ ok: true });
  });
  it('skips switches, hidden areas, offline devices and origins', () => {
    const r = reachability(world, progress({ revealed: ['home'] }));
    expect([...r.keys()].sort()).toEqual(['pc2', 'r1']);
    expect(reachability(world, progress()).has('far')).toBe(false);
  });
  it('picks one route when two origins reach a device', () => {
    const r = reachability(world, progress({ entries: typed, weapons: ['gateway'], origins: ['home', 'admin'], powered: ['far'] }));
    expect(r.get('far')).toMatchObject({ ok: true });
    expect(r.has('admin')).toBe(false);
  });
});

describe('reachability with a borrowed address', () => {
  it('does not count a device whose address belongs to another device', () => {
    const p = progress({ weapons: ['gateway'], entries: { ...typed, 'pc2:eth0:ip': ['192', '168', '2', '20'] } });
    expect(reachability(world, p).get('pc2')!.ok).toBe(false);
  });
  it('says where the packet went instead, and blames the borrowed address', () => {
    const p = progress({ weapons: ['gateway'], entries: { ...typed, 'pc2:eth0:ip': ['192', '168', '2', '20'] } });
    const r = reachability(world, p).get('pc2')!;
    expect(r.result.ok).toBe(false);
    expect(r.result.failure).toMatchObject({ at: 'pc3', reason: 'ADDRESS_ELSEWHERE', slot: { device: 'pc2', iface: 'eth0', field: 'ip' } });
    expect(r.result.trace.every((h) => h.direction === 'request')).toBe(true);
  });
});
