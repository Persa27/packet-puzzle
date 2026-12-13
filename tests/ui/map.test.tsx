// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../src/ui/App';
import { t } from '../../src/i18n';
import { world } from '../../src/world/map';
import { initialProgress, settle } from '../../src/world/progress';
import { SAVE_KEY, saveProgress } from '../../src/world/save';
import { replay } from '../world/replay';

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ shouldAdvanceTime: true });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const user = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
const points = () => screen.getByTestId('points').textContent;

async function play() {
  const u = user();
  render(<App />);
  await u.click(screen.getByRole('button', { name: 'あそぶ' }));
  return u;
}
async function typeInto(u: ReturnType<typeof user>, label: string, text: string) {
  const box = screen.getAllByLabelText(label)[0]!;
  await u.clear(box);
  await u.type(box, text);
}
async function openHome(u: ReturnType<typeof user>) {
  await typeInto(u, 'PC2 の IP アドレス 第3オクテット', '1');
  await typeInto(u, 'PC2 の IP アドレス 第4オクテット', '20');
}

describe('the map screen', () => {
  it('starts at home and opens PC2 once its address is typed', async () => {
    const u = await play();
    expect(screen.getAllByText('家の LAN').length).toBeGreaterThan(0);
    expect(points()).toBe('1 パケット');
    await openHome(u);
    expect(screen.getByRole('status').textContent).toContain('PC2 に開通！ +1');
    expect(points()).toBe('2 パケット');
  });

  it('earns income while open', async () => {
    const u = await play();
    await openHome(u);
    await act(async () => {
      vi.advanceTimersByTime(5000);
    });
    expect(points()).toBe('3 パケット');
  });

  it('sells weapons in order and introduces them', async () => {
    const u = await play();
    const shop = screen.getByRole('region', { name: 'ショップ' });
    expect((within(shop).getAllByRole('button', { name: '買う' })[1] as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryAllByLabelText('ホーム PC の デフォルトゲートウェイ 第3オクテット')).toHaveLength(0);
    await openHome(u);
    await typeInto(u, 'プリンター の IP アドレス 第3オクテット', '1');
    expect(points()).toBe('3 パケット');
    await u.click(within(shop).getAllByRole('button', { name: '買う' })[0]!);
    expect(screen.getByRole('dialog', { name: 'ピコ' }).textContent).toContain('外へ出るときの出口');
    await u.click(screen.getByRole('button', { name: 'わかった' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getAllByLabelText('ホーム PC の デフォルトゲートウェイ 第3オクテット').length).toBeGreaterThan(0);
    expect((within(shop).getByRole('button', { name: '持っている' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('keeps progress after a reload', async () => {
    saveProgress({ ...settle(world, initialProgress(world)).progress, points: 9, weapons: ['gateway'] });
    await play();
    expect(points()).toBe('9 パケット');
    expect(within(screen.getByRole('region', { name: 'ショップ' })).getByRole('button', { name: '持っている' })).toBeDefined();
    cleanup();
    await play();
    expect(points()).toBe('9 パケット');
    expect(JSON.parse(localStorage.getItem(SAVE_KEY)!).weapons).toEqual(['gateway']);
  });

  it('explains why a selected device is not reached', async () => {
    const u = await play();
    await u.click(screen.getByRole('button', { name: /^プリンター（/ }));
    const reason = settle(world, initialProgress(world)).reach.get('printer')!.result.failure!.reason;
    expect(screen.getByRole('region', { name: '経路' }).textContent).toContain(t(`failure.${reason}`));
  });

  it('shows the ending once', async () => {
    saveProgress(replay());
    const u = await play();
    expect(screen.getByRole('dialog', { name: 'ピコ' }).textContent).toContain('とどいた！');
    await u.click(screen.getByRole('button', { name: 'わかった' }));
    cleanup();
    await play();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('toasts', () => {
  it('fade after a few seconds', async () => {
    const u = await play();
    await openHome(u);
    expect(screen.getByRole('status').textContent).toContain('PC2 に開通！');
    await act(async () => {
      vi.advanceTimersByTime(4500);
    });
    expect(screen.getByRole('status').textContent).toBe('');
  });
});
