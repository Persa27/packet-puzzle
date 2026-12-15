// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../src/ui/App';
import { deviceName, t } from '../../src/i18n';
import { initialProgress, settle } from '../../src/world/progress';
import { saveProgress, stageSaveKey } from '../../src/world/save';
import { stageById } from '../../src/world/stages';
import { replay } from '../world/replay';

const world = stageById('1')!.world;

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
const progressText = () => screen.getByTestId('progress').textContent;
const stageButton = (n: number) => screen.getByRole('button', { name: new RegExp(`^ステージ ${n}`) });

async function play(stage = 1) {
  const u = user();
  window.history.replaceState(null, '', '/');
  render(<App />);
  await u.click(stageButton(stage));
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
const isTarget = (id: string) => document.querySelector(`[data-device="${id}"]`)!.classList.contains('is-target');

describe('the home screen', () => {
  it('lists the stages to pick, with no story', () => {
    render(<App />);
    expect(stageButton(1).textContent).toContain('同じネットワーク');
    expect(stageButton(2).textContent).toContain('ルーターの向こう');
    expect(stageButton(3).textContent).toContain('インターネットへ');
    expect(document.body.textContent).not.toMatch(/ハッカー|ハック|ピコ/);
  });

  it('opens a stage straight from its link', () => {
    window.history.replaceState(null, '', '/?stage=2');
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('ルーターの向こう');
  });

  it('goes back to the list, and marks a cleared stage', async () => {
    saveProgress(replay(world.solution, world), stageSaveKey('1'));
    const u = await play(1);
    await u.click(screen.getByRole('button', { name: 'ステージ選択' }));
    expect(stageButton(1).textContent).toContain('クリア');
    expect(stageButton(2).textContent).not.toContain('クリア');
  });
});

describe('the map screen', () => {
  it('starts at home and opens PC2 once its address is typed', async () => {
    const u = await play();
    expect(screen.getAllByText('家の LAN').length).toBeGreaterThan(0);
    expect(progressText()).toBe(`つながったエリア 0/3`);
    await openHome(u);
    expect(screen.getByRole('status').textContent).toContain('PC2 に開通！');
    expect(progressText()).toBe(`つながったエリア 1/3`);
  });

  it('has no points and no shop', async () => {
    await play();
    expect(screen.queryByText(/パケット$/)).toBeNull();
    expect(screen.queryByRole('region', { name: 'ショップ' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'ショップ' })).toBeNull();
  });

  it('starts stage 2 with the gateway field, and keeps each stage\'s progress apart', async () => {
    const u = await play(2);
    expect(screen.getAllByLabelText('ホーム PC の デフォルトゲートウェイ 第3オクテット').length).toBeGreaterThan(0);
    await typeInto(u, 'ホーム PC の デフォルトゲートウェイ 第3オクテット', '1');
    cleanup();
    await play(2);
    expect((screen.getAllByLabelText('ホーム PC の デフォルトゲートウェイ 第3オクテット')[0] as HTMLInputElement).value).toBe('1');
    cleanup();
    await play(1);
    expect(screen.queryAllByLabelText('ホーム PC の デフォルトゲートウェイ 第3オクテット')).toHaveLength(0);
  });

  it('shows no route box until a device is picked, to leave room for the guide', async () => {
    await play();
    expect(screen.queryByRole('region', { name: '経路' })).toBeNull();
    expect(document.body.textContent).not.toContain('パケットが届くかどうか');
  });

  it('shows no separate settings panel: the settings stay on the board', async () => {
    const u = await play();
    await u.click(screen.getByRole('button', { name: /^PC2（/ }));
    expect(screen.queryByRole('region', { name: '設定' })).toBeNull();
  });

  it('makes the devices to set now stand out', async () => {
    const u = await play();
    expect(isTarget('pc2')).toBe(true);
    expect(isTarget('home')).toBe(false);
    await openHome(u);
    expect(isTarget('pc2')).toBe(false);
    expect(isTarget('printer')).toBe(true);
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

  it('says the stage is cleared and leads on to the next one', async () => {
    saveProgress(replay(world.solution, world), stageSaveKey('1'));
    const u = await play(1);
    const guide = screen.getByRole('region', { name: 'ガイド' });
    expect(guide.textContent).toContain('ステージクリア');
    await u.click(screen.getByRole('button', { name: '次のステージへ' }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('ルーターの向こう');
  });

  it('has no story character', async () => {
    await play();
    expect(document.body.textContent).not.toMatch(/ピコ|ハッカー/);
  });
});

describe('router settings', () => {
  it('calls a router\'s way out its default route, not a default gateway', async () => {
    await play(3);
    expect(screen.getAllByText('デフォルトルート').length).toBeGreaterThan(0);
  });
});

describe('the guide', () => {
  it('shows the hints from the start, without a button to open them', async () => {
    await play();
    expect(screen.getByRole('tab', { name: 'ヒント' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('region', { name: 'ヒント' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'ヒント' })).toBeNull();
  });

  it('keeps an opened hint step when another device is picked and picked back', async () => {
    const u = await play();
    await u.click(screen.getByRole('button', { name: 'ヒントを見る' }));
    const first = screen.getByRole('region', { name: 'ヒント' }).textContent;
    await u.click(screen.getByRole('button', { name: /^PC2（/ }));
    expect(screen.getByRole('region', { name: 'ヒント' }).textContent).toBe(first);
  });

  it('says in one line what to do now', async () => {
    const u = await play();
    const guide = () => screen.getByRole('region', { name: 'ガイド' }).textContent;
    expect(guide()).toContain('いまの目標：PC2 にパケットを届けよう');
    await openHome(u);
    expect(guide()).toContain('いまの目標：プリンター にパケットを届けよう');
  });

  it('picks the device whose bubble is being typed into', async () => {
    const u = await play();
    await u.click(screen.getAllByLabelText('PC2 の IP アドレス 第3オクテット')[0]!);
    expect(screen.getByRole('region', { name: '経路' })).toBeTruthy();
  });

  it('asks where the packet stops before showing the answer', async () => {
    const u = await play();
    for (const label of ['ヒントを見る', 'もう少し教えて', '答えを見る']) await u.click(screen.getByRole('button', { name: label }));
    const hints = () => screen.getByRole('region', { name: 'ヒント' }).textContent;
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
    const other = at === 'home' ? 'sw1' : 'home';
    await u.click(screen.getByRole('button', { name: new RegExp(`^${deviceName(other, world.network.devices.find((d) => d.id === other)!.kind)}（`) }));
    const text = screen.getByRole('region', { name: 'ヒント' }).textContent;
    expect(text).toContain('実は');
    expect(text).toContain(t('hint.home.action'));
  });

  it('lets a player who has no idea see the answer anyway', async () => {
    const u = await play();
    for (const label of ['ヒントを見る', 'もう少し教えて', '答えを見る', 'わからない']) await u.click(screen.getByRole('button', { name: label }));
    expect(screen.getByRole('region', { name: 'ヒント' }).textContent).toContain(t('hint.home.action'));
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
