// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { initialProgress } from '../../src/world/progress';
import { SAVE_KEY, clearProgress, loadProgress, saveProgress } from '../../src/world/save';
import { fixtureWorld } from './fixture';

const world = fixtureWorld();

beforeEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('save', () => {
  it('reads an older save that still has points, keeping its weapons and entries', () => {
    const p = { ...initialProgress(world), weapons: ['gateway' as const] };
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...p, points: 7 }));
    expect(loadProgress(world)).toEqual(p);
  });
  it('round-trips weapons and entries', () => {
    const p = { ...initialProgress(world), weapons: ['gateway' as const] };
    p.entries = { ...p.entries, 'pc2:eth0:ip': ['192', '168', '1', '20'] };
    saveProgress(p);
    expect(loadProgress(world)).toEqual(p);
  });
  it.each([['{not json'], [JSON.stringify({ ...initialProgress(world), version: 0 })], [JSON.stringify({ ...initialProgress(world), weapons: ['laser'] })]])(
    'starts fresh from unreadable data %#',
    (raw) => {
      localStorage.setItem(SAVE_KEY, raw);
      expect(loadProgress(world)).toEqual(initialProgress(world));
    },
  );
  it('starts fresh when storage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('no storage');
    });
    expect(loadProgress(world)).toEqual(initialProgress(world));
  });
  it('drops unknown entries and fills missing ones; clear removes the save', () => {
    const p = initialProgress(world);
    saveProgress({ ...p, entries: { 'ghost:eth0:ip': ['1', '2', '3', '4'] } });
    expect(loadProgress(world).entries).toEqual(p.entries);
    clearProgress();
    expect(localStorage.getItem(SAVE_KEY)).toBeNull();
  });
});
