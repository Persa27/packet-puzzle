// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { world } from '../../src/world/map';
import { appendLog, clearLog, emptyLog, LOG_KEY, loadLog, saveLog, summarize } from '../../src/world/playLog';

beforeEach(() => localStorage.clear());

const T0 = 1_000_000;

describe('the play log', () => {
  it('records events with the time since play started', () => {
    let log = emptyLog(T0);
    log = appendLog(log, { kind: 'opened', device: 'pc2' }, T0 + 30_000);
    expect(log.events).toEqual([{ at: 30_000, kind: 'opened', device: 'pc2' }]);
  });

  it('survives a reload, and starts over when cleared', () => {
    saveLog(appendLog(emptyLog(T0), { kind: 'hint', area: 'home', step: 1 }, T0 + 5000));
    expect(loadLog(T0 + 9000).events).toHaveLength(1);
    clearLog();
    expect(localStorage.getItem(LOG_KEY)).toBeNull();
    expect(loadLog(T0 + 9000)).toEqual(emptyLog(T0 + 9000));
  });

  it('starts over when what is stored cannot be read', () => {
    localStorage.setItem(LOG_KEY, '{"version":9}');
    expect(loadLog(T0).events).toEqual([]);
  });

  it('sums up each area: when it opened, how far the hints went and how the guess went', () => {
    let log = emptyLog(T0);
    log = appendLog(log, { kind: 'hint', area: 'home', step: 1 }, T0 + 10_000);
    log = appendLog(log, { kind: 'hint', area: 'home', step: 2 }, T0 + 20_000);
    log = appendLog(log, { kind: 'guess', area: 'home', result: 'wrong' }, T0 + 25_000);
    log = appendLog(log, { kind: 'hint', area: 'home', step: 3 }, T0 + 25_000);
    log = appendLog(log, { kind: 'opened', device: 'pc2' }, T0 + 40_000);
    const s = summarize(world, log);
    const home = s.areas.find((a) => a.area === 'home')!;
    expect(home).toEqual({ area: 'home', name: '家の LAN', openedAtSec: 40, hintSteps: 3, guess: 'wrong' });
    const back = s.areas.find((a) => a.area === 'back')!;
    expect(back).toMatchObject({ openedAtSec: null, hintSteps: 0, guess: null });
  });

  it('counts only active time: a long break adds at most two minutes', () => {
    let log = emptyLog(T0);
    log = appendLog(log, { kind: 'hint', area: 'home', step: 1 }, T0 + 60_000);
    // The next day.
    log = appendLog(log, { kind: 'opened', device: 'pc2' }, T0 + 60_000 + 24 * 3600_000);
    const s = summarize(world, log);
    expect(s.activeSec).toBe(60 + 120);
    expect(s.areas.find((a) => a.area === 'home')!.openedAtSec).toBe(180);
  });

  it('keeps nothing that names the player', () => {
    const text = JSON.stringify(summarize(world, appendLog(emptyLog(T0), { kind: 'opened', device: 'pc2' }, T0 + 1000)));
    expect(text).not.toMatch(/Mozilla|userAgent|@/);
    expect(Object.keys(JSON.parse(text)).sort()).toEqual(['activeSec', 'areas', 'version']);
  });
});
