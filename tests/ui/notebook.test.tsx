// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../src/ui/App';
import { settle, typeOctet } from '../../src/world/progress';
import { saveProgress, stageSaveKey } from '../../src/world/save';
import { stageById } from '../../src/world/stages';
import { replay } from '../world/replay';

const stage = (id: string) => stageById(id)!.world;
const cleared = (id: string) => saveProgress(replay(stage(id).solution, stage(id)), stageSaveKey(id));

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
  vi.useFakeTimers({ shouldAdvanceTime: true });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const user = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

async function play(n = 1) {
  const u = user();
  window.history.replaceState(null, '', '/');
  render(<App />);
  await u.click(screen.getByRole('button', { name: new RegExp(`^ステージ ${n}`) }));
  return u;
}
async function openNotebook(u: ReturnType<typeof user>) {
  await u.click(screen.getByRole('tab', { name: 'ふりかえり' }));
  return screen.getByRole('region', { name: 'ふりかえり' });
}
const tab = (book: HTMLElement, name: string) => within(book).getByRole('tab', { name }) as HTMLButtonElement;

describe('the review notebook', () => {
  it('opens on the IP address page, with why it is needed and what to write', async () => {
    const u = await play();
    const book = await openNotebook(u);
    expect(tab(book, 'IP アドレス').getAttribute('aria-selected')).toBe('true');
    const page = within(book).getByRole('tabpanel');
    expect(page.textContent).toContain('なぜ必要？');
    expect(page.textContent).toContain('何を書く？');
    expect(page.textContent).toContain('住所');
  });

  it('keeps the pages for weapons not yet met hidden', async () => {
    const u = await play();
    const book = await openNotebook(u);
    expect(tab(book, 'サブネットマスク').disabled).toBe(false);
    const hidden = within(book).getAllByRole('tab', { name: 'まだ出会っていない' }) as HTMLButtonElement[];
    expect(hidden).toHaveLength(2);
    expect(hidden.every((b) => b.disabled)).toBe(true);
    expect(book.textContent).not.toContain('ゲートウェイ');
  });

  it('shows the values that worked in the stage', async () => {
    cleared('1');
    const u = await play(1);
    const book = await openNotebook(u);
    expect(within(book).getByRole('tabpanel').textContent).toContain('PC2 → 192.168.1.20');
    await u.click(tab(book, 'サブネットマスク'));
    expect(within(book).getByRole('tabpanel').textContent).toContain('タブレット → 255.255.255.0');
  });

  it('shows the gateways and DNS servers that worked in the later stages', async () => {
    cleared('2');
    cleared('3');
    let u = await play(2);
    let book = await openNotebook(u);
    await u.click(tab(book, 'デフォルトゲートウェイ'));
    const gw = within(book).getByRole('tabpanel').textContent;
    expect(gw).toContain('ホーム PC → 192.168.1.1（ルーター1）');
    expect(gw).toContain('PC3 → 192.168.2.1（ルーター1）');
    cleanup();
    u = await play(3);
    book = await openNotebook(u);
    await u.click(tab(book, 'DNS'));
    expect(within(book).getByRole('tabpanel').textContent).toContain('ホーム PC → 198.51.100.53（DNS サーバー）');
  });

  it('leaves out a value that does not work yet', async () => {
    const world = stage('2');
    const gw = { device: 'home', iface: 'eth0', field: 'gateway' } as const;
    // The home PC's own address as its gateway: filled in, but pointing at itself.
    const p = typeOctet(world, typeOctet(world, replay([], world), gw, 2, '1'), gw, 3, '10');
    saveProgress(settle(world, p).progress, stageSaveKey('2'));
    const u = await play(2);
    const book = await openNotebook(u);
    await u.click(tab(book, 'デフォルトゲートウェイ'));
    expect(within(book).getByRole('tabpanel').textContent).not.toContain('→');
  });

  it('opens beside the board instead of covering it', async () => {
    const u = await play();
    await openNotebook(u);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('region', { name: 'ガイド' }).contains(screen.getByRole('region', { name: 'ふりかえり' }))).toBe(true);
  });

  it('switches back to the hints without losing the page', async () => {
    const u = await play();
    const book = await openNotebook(u);
    await u.click(tab(book, 'サブネットマスク'));
    await u.click(screen.getByRole('tab', { name: 'ヒント' }));
    expect(screen.getByRole('region', { name: 'ヒント' })).toBeTruthy();
    const again = await openNotebook(u);
    expect(tab(again, 'サブネットマスク').getAttribute('aria-selected')).toBe('true');
  });

  it('writes out a record of this play, kept only on this device', async () => {
    const blobs: Blob[] = [];
    URL.createObjectURL = vi.fn((b: Blob) => {
      blobs.push(b);
      return 'blob:record';
    });
    URL.revokeObjectURL = vi.fn();
    const u = await play();
    const box = (n: number) => screen.getAllByLabelText(`PC2 の IP アドレス 第${n}オクテット`)[0]!;
    await u.type(box(3), '1');
    await u.type(box(4), '20');
    const book = await openNotebook(u);
    expect(screen.getByRole('region', { name: 'ガイド' }).textContent).toContain('送信しません');
    await u.click(screen.getByRole('button', { name: 'プレイの記録を書き出す' }));
    expect(blobs).toHaveLength(1);
    const record = JSON.parse(await blobs[0]!.text());
    expect(record.summary.areas.find((a: { area: string }) => a.area === 'home').openedAtSec).not.toBeNull();
    expect(record.events.some((e: { kind: string; device?: string }) => e.kind === 'opened' && e.device === 'pc2')).toBe(true);
    expect(book).toBeTruthy();
  });
});
