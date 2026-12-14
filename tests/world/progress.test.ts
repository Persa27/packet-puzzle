import { describe, it, expect } from 'vitest';
import { initialProgress, settle, typeOctet } from '../../src/world/progress';
import type { Progress } from '../../src/world/schema';
import { fixtureWorld } from './fixture';

const world = fixtureWorld();
const pc2Ip = { device: 'pc2', iface: 'eth0', field: 'ip' } as const;
const homeGw = { device: 'home', iface: 'eth0', field: 'gateway' } as const;

const start = () => settle(world, initialProgress(world)).progress;
function typePc2(p: Progress, third = '1', fourth = '20') {
  return typeOctet(world, typeOctet(world, p, pc2Ip, 2, third), pc2Ip, 3, fourth);
}

describe('initialProgress', () => {
  it('starts at home with its neighbours visible and nothing earned', () => {
    const p = initialProgress(world);
    expect(p).not.toHaveProperty('points');
    expect(p).toMatchObject({ version: 1, weapons: [], origins: ['home'], opened: [], endingSeen: false });
    expect([...p.revealed].sort()).toEqual(['admin', 'home', 'next']);
    expect(p.entries['pc2:eth0:ip']).toEqual(['192', '168', '', '']);
  });
});

describe('settle', () => {
  it('opens the router at once', () => {
    const r = settle(world, initialProgress(world));
    expect(r.events).toEqual([{ kind: 'opened', device: 'r1' }]);
    expect(r.progress.opened).toEqual(['r1']);
  });

  it('opens pc2 once its address is typed, and hands over the gateway the home LAN earns', () => {
    const r = settle(world, typePc2(start()));
    expect(r.progress.opened).toContain('pc2');
    expect(r.progress.weapons).toEqual(['gateway']);
    expect(r.events).toEqual([
      { kind: 'opened', device: 'pc2' },
      { kind: 'weapon', weapon: 'gateway' },
    ]);
  });

  it('keeps an opened device and its weapon when the route breaks, and announces nothing twice', () => {
    const opened = settle(world, typePc2(start())).progress;
    const broken = settle(world, typeOctet(world, opened, pc2Ip, 3, ''));
    expect(broken.progress.opened).toContain('pc2');
    expect(broken.progress.weapons).toEqual(['gateway']);
    expect(broken.reach.get('pc2')!.ok).toBe(false);
    const fixed = settle(world, typeOctet(world, broken.progress, pc2Ip, 3, '20'));
    expect(fixed.events).toEqual([]);
  });

  it('reveals areas a newer map added next to devices an old save had already opened', () => {
    const reached = settle(world, typePc2(start())).progress;
    const area = world.areas.find((x) => x.devices.includes('pc2'))!.id;
    const hidden = reached.revealed.filter((x) => x !== area && x !== 'home');
    expect(hidden.length).toBeGreaterThan(0);
    // An old save: pc2 opened, but the areas beside it were not on the map back then.
    const old = { ...reached, revealed: reached.revealed.filter((x) => !hidden.includes(x)) };
    const r = settle(world, old);
    for (const h of hidden) expect(r.progress.revealed).toContain(h);
  });

  it('waits for every device a weapon needs', () => {
    const w = { ...world, rewards: [{ weapon: 'gateway' as const, after: ['pc2', 'pc3'] }] };
    const r = settle(w, typePc2(settle(w, initialProgress(w)).progress));
    expect(r.progress.weapons).toEqual([]);
  });

  it('runs a gimmick chain in one call, paying each bonus once', () => {
    let p: Progress = { ...start(), weapons: ['gateway'] };
    p = typeOctet(world, typeOctet(world, p, homeGw, 2, '1'), homeGw, 3, '1');
    const r = settle(world, p);
    const order = r.events.filter((e) => ('device' in e ? e.device === 'admin' || e.device === 'far' : false));
    expect(order).toEqual([
      { kind: 'opened', device: 'admin' },
      { kind: 'gimmick', device: 'admin' },
      { kind: 'opened', device: 'far' },
    ]);
    expect(r.progress.powered).toEqual(['far']);
    expect(r.progress.triggered).toEqual(['admin']);
    expect(settle(world, r.progress).events).toEqual([]);
  });
});

describe('typing', () => {
  it('ignores typing into a field whose weapon is not owned', () => {
    const p = start();
    expect(typeOctet(world, p, homeGw, 2, '1')).toBe(p);
  });
});
