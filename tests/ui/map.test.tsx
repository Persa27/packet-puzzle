// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../src/ui/App';
import { deviceName, t } from '../../src/i18n';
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
const progressText = () => screen.getByTestId('progress').textContent;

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
    expect(progressText()).toBe(`つながったエリア 0/${world.areas.length}`);
    await openHome(u);
    expect(screen.getByRole('status').textContent).toContain('PC2 に開通！');
    expect(progressText()).toBe(`つながったエリア 1/${world.areas.length}`);
  });

  it('has no points and no shop', async () => {
    await play();
    expect(screen.queryByText(/パケット$/)).toBeNull();
    expect(screen.queryByRole('region', { name: 'ショップ' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'ショップ' })).toBeNull();
  });

  it('hands over the gateway once the home LAN is connected, and introduces it', async () => {
    const u = await play();
    expect(screen.queryAllByLabelText('ホーム PC の デフォルトゲートウェイ 第3オクテット')).toHaveLength(0);
    await openHome(u);
    expect(screen.queryByRole('dialog')).toBeNull();
    await typeInto(u, 'プリンター の IP アドレス 第3オクテット', '1');
    expect(screen.getByRole('status').textContent).toContain('デフォルトゲートウェイ を手に入れた！');
    expect(screen.queryByRole('dialog')).toBeNull();
    const piko = screen.getByRole('region', { name: 'ピコ' });
    expect(piko.textContent).toContain('外へ出るときの出口');
    expect(screen.getByRole('region', { name: 'ガイド' }).contains(piko)).toBe(true);
    await u.click(screen.getByRole('button', { name: 'わかった' }));
    expect(screen.queryByRole('region', { name: 'ピコ' })).toBeNull();
    expect(screen.getAllByLabelText('ホーム PC の デフォルトゲートウェイ 第3オクテット').length).toBeGreaterThan(0);
  });

  it('keeps progress after a reload', async () => {
    saveProgress({ ...settle(world, initialProgress(world)).progress, weapons: ['gateway'], introsSeen: ['gateway'] });
    await play();
    expect(screen.getAllByLabelText('ホーム PC の デフォルトゲートウェイ 第3オクテット').length).toBeGreaterThan(0);
    cleanup();
    await play();
    expect(JSON.parse(localStorage.getItem(SAVE_KEY)!).weapons).toEqual(['gateway']);
  });

  it('shows no route box until a device is picked, to leave room for the guide', async () => {
    await play();
    expect(screen.queryByRole('region', { name: '経路' })).toBeNull();
    expect(document.body.textContent).not.toContain('パケットが届くかどうか');
  });

  it('shows no settings panel until a device is picked', async () => {
    const u = await play();
    expect(screen.queryByRole('region', { name: '設定' })).toBeNull();
    expect(document.body.textContent).not.toContain('設定が表示されます');
    await u.click(screen.getByRole('button', { name: /^PC2（/ }));
    expect(screen.getByRole('region', { name: '設定' })).toBeTruthy();
  });

  it('explains why a selected device is not reached', async () => {
    const u = await play();
    await u.click(screen.getByRole('button', { name: /^プリンター（/ }));
    const reason = settle(world, initialProgress(world)).reach.get('printer')!.result.failure!.reason;
    const route = screen.getByRole('region', { name: '経路' }).textContent;
    expect(route).toContain(t(`failure.${reason}`));
    // Marked with a sign, not only with red.
    expect(route).toContain('✕');
  });

  it('shows the ending once', async () => {
    saveProgress(replay());
    const u = await play();
    expect(screen.getByRole('region', { name: 'ピコ' }).textContent).toContain('とどいた！');
    await u.click(screen.getByRole('button', { name: 'わかった' }));
    cleanup();
    await play();
    expect(screen.queryByRole('region', { name: 'ピコ' })).toBeNull();
  });
});

describe('router settings', () => {
  it('calls a router\'s way out its default route, not a default gateway', async () => {
    const u = await play();
    expect(screen.getAllByText('デフォルトルート').length).toBeGreaterThan(0);
    await u.click(screen.getByRole('button', { name: /^ルーター1（/ }));
    const panel = screen.getByRole('region', { name: '設定' });
    expect(panel.textContent).toContain('デフォルトルート');
    expect(panel.textContent).not.toContain('ゲートウェイ');
  });
});

describe('the guide', () => {
  it('shows the hints from the start, without a button to open them', async () => {
    await play();
    expect(screen.getByRole('tab', { name: 'ヒント' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('region', { name: 'ピコのヒント' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'ヒント' })).toBeNull();
  });

  it('keeps an opened hint step when another device is picked and picked back', async () => {
    const u = await play();
    await u.click(screen.getByRole('button', { name: 'ヒントを見る' }));
    const first = screen.getByRole('region', { name: 'ピコのヒント' }).textContent;
    await u.click(screen.getByRole('button', { name: /^PC2（/ }));
    expect(screen.getByRole('region', { name: 'ピコのヒント' }).textContent).toBe(first);
  });

  it('says in one line what to do now', async () => {
    const u = await play();
    const guide = () => screen.getByRole('region', { name: 'ガイド' }).textContent;
    expect(guide()).toContain('いまの目標：PC2 にパケットを届けよう');
    await openHome(u);
    expect(guide()).toContain('いまの目標：プリンター にパケットを届けよう');
  });

  it('opens the settings of the device whose bubble is being typed into', async () => {
    const u = await play();
    await u.click(screen.getAllByLabelText('PC2 の IP アドレス 第3オクテット')[0]!);
    expect(screen.getByRole('region', { name: '設定' }).querySelector('h2')?.textContent).toBe('PC2');
  });

  it('asks where the packet stops before showing the answer', async () => {
    const u = await play();
    for (const label of ['ヒントを見る', 'もう少し教えて', '答えを見る']) await u.click(screen.getByRole('button', { name: label }));
    const hints = () => screen.getByRole('region', { name: 'ピコのヒント' }).textContent;
    expect(hints()).toContain('どの機器で止まっている');
    expect(hints()).not.toContain(t('hint.home.action'));
    const at = settle(world, initialProgress(world)).reach.get('pc2')!.result.failure!.at;
    const kind = world.network.devices.find((d) => d.id === at)!.kind;
    await u.click(screen.getByRole('button', { name: new RegExp(`^${deviceName(at, kind)}（`) }));
    expect(hints()).toContain('当たり');
    expect(hints()).toContain(t('hint.home.action'));
  });

  it('says where it really stopped after a wrong guess', async () => {
    const u = await play();
    for (const label of ['ヒントを見る', 'もう少し教えて', '答えを見る']) await u.click(screen.getByRole('button', { name: label }));
    const at = settle(world, initialProgress(world)).reach.get('pc2')!.result.failure!.at;
    const other = at === 'r1' ? 'sw1' : 'r1';
    await u.click(screen.getByRole('button', { name: new RegExp(`^${deviceName(other, world.network.devices.find((d) => d.id === other)!.kind)}（`) }));
    const text = screen.getByRole('region', { name: 'ピコのヒント' }).textContent;
    expect(text).toContain('実は');
    expect(text).toContain(t('hint.home.action'));
  });

  it('lets a player who has no idea see the answer anyway', async () => {
    const u = await play();
    for (const label of ['ヒントを見る', 'もう少し教えて', '答えを見る', 'わからない']) await u.click(screen.getByRole('button', { name: label }));
    expect(screen.getByRole('region', { name: 'ピコのヒント' }).textContent).toContain(t('hint.home.action'));
  });

  it('is never hidden behind a closed drawer', async () => {
    await play();
    expect(screen.getByRole('region', { name: 'ガイド' }).closest('[inert]')).toBeNull();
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
