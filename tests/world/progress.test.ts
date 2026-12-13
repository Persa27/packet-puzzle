import { describe, it, expect } from 'vitest';
import { PRICES } from '../../src/world/balance';
import { addIncome, buy, initialProgress, settle, typeOctet } from '../../src/world/progress';
import { incomePerSecond } from '../../src/world/reach';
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
    expect(p).toMatchObject({ version: 1, points: 0, weapons: [], origins: ['home'], opened: [], endingSeen: false });
    expect([...p.revealed].sort()).toEqual(['admin', 'home', 'next']);
    expect(p.entries['pc2:eth0:ip']).toEqual(['192', '168', '', '']);
  });
});

describe('settle', () => {
  it('opens the router at once and pays its bonus', () => {
    const r = settle(world, initialProgress(world));
    expect(r.events).toEqual([{ kind: 'opened', device: 'r1', points: 1 }]);
    expect(r.progress.points).toBe(1);
    expect(r.progress.opened).toEqual(['r1']);
  });

  it('opens pc2 once its address is typed', () => {
    const r = settle(world, typePc2(start()));
    expect(r.progress.points).toBe(2);
    expect(r.progress.opened).toContain('pc2');
  });

  it('keeps an opened device and its points when the route breaks, and pays no second bonus', () => {
    const opened = settle(world, typePc2(start())).progress;
    const broken = settle(world, typeOctet(world, opened, pc2Ip, 3, ''));
    expect(broken.progress.opened).toContain('pc2');
    expect(broken.progress.points).toBe(2);
    expect(broken.reach.get('pc2')!.ok).toBe(false);
    const fixed = settle(world, typeOctet(world, broken.progress, pc2Ip, 3, '20'));
    expect(fixed.progress.points).toBe(2);
    expect(fixed.events).toEqual([]);
  });

  it('runs a gimmick chain in one call, paying each bonus once', () => {
    let p: Progress = { ...start(), weapons: ['gateway'] };
    p = typeOctet(world, typeOctet(world, p, homeGw, 2, '1'), homeGw, 3, '1');
    const r = settle(world, p);
    const order = r.events.filter((e) => ('device' in e ? e.device === 'admin' || e.device === 'far' : false));
    expect(order).toEqual([
      { kind: 'opened', device: 'admin', points: 3 },
      { kind: 'gimmick', device: 'admin' },
      { kind: 'opened', device: 'far', points: 3 },
    ]);
    expect(r.progress.powered).toEqual(['far']);
    expect(r.progress.triggered).toEqual(['admin']);
    expect(settle(world, r.progress).events).toEqual([]);
  });
});

describe('buy', () => {
  it('buys with exactly enough points', () => {
    const r = buy(world, { ...start(), points: PRICES.gateway }, 'gateway');
    expect(r).toMatchObject({ ok: true, progress: { points: 0, weapons: ['gateway'] } });
  });
  it('refuses a weapon already owned, out of order, or too dear, changing nothing', () => {
    const p = { ...start(), points: 1000, weapons: ['gateway' as const] };
    expect(buy(world, p, 'gateway')).toEqual({ ok: false, reason: 'OWNED' });
    expect(buy(world, { ...start(), points: 1000 }, 'dns')).toEqual({ ok: false, reason: 'ORDER' });
    const poor = { ...start(), points: PRICES.gateway - 1 };
    const before = structuredClone(poor);
    expect(buy(world, poor, 'gateway')).toEqual({ ok: false, reason: 'POINTS' });
    expect(poor).toEqual(before);
  });
});

describe('typing and income', () => {
  it('ignores typing into a field whose weapon is not owned', () => {
    const p = start();
    expect(typeOctet(world, p, homeGw, 2, '1')).toBe(p);
  });
  it('adds income for the seconds that passed', () => {
    const r = settle(world, typePc2(start()));
    expect(addIncome(r.progress, r.reach, 2).points).toBeCloseTo(r.progress.points + 2 * incomePerSecond(r.reach));
  });
});
