// @vitest-environment jsdom
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, cleanup, within, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../src/ui/App';
import { LevelScreen } from '../../src/ui/LevelScreen';
import { ch1_01 } from '../../src/levels/samples/ch1-01';
import { ch2_01 } from '../../src/levels/samples/ch2-01';
import { HOLD_MS, LEG_MS } from '../../src/game/packet';

// The packet animation runs on timers; tests move the clock by hand.
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const user = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
const goals = () => screen.getByRole('region', { name: 'ゴール' });
const hand = () => screen.getByRole('region', { name: '手札' });
const panel = () => screen.getByRole('region', { name: '設定' });
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
async function put(value: string, slotLabel: string) {
  const u = user();
  await u.click(within(hand()).getByRole('button', { name: new RegExp(value.replace(/\./g, '\\.')) }));
  await u.click(within(panel()).getByRole('button', { name: new RegExp(`^${slotLabel}`) }));
}

describe('playing a level', () => {
  it('has no send button: the network is checked all the time', () => {
    render(<LevelScreen level={ch1_01} onExit={() => {}} />);
    expect(screen.queryByRole('button', { name: '送信' })).toBeNull();
    expect(within(goals()).getByText(/PC1 → 192\.168\.1\.20/)).toBeTruthy();
    expect(within(goals()).getByText('ping')).toBeTruthy();
  });

  it('shows from the start why the packet does not arrive', () => {
    render(<LevelScreen level={ch1_01} onExit={() => {}} />);
    expect(within(goals()).getByText('未達成')).toBeTruthy();
    expect(within(goals()).getByText(/相手が見つからないみたい/)).toBeTruthy();
  });

  it('clears ch1-01 when the packet reaches pc2, not before', async () => {
    render(<LevelScreen level={ch1_01} onExit={() => {}} />);
    await put('192.168.1.20', 'IP アドレス');
    await put('255.255.255.0', 'サブネットマスク');
    expect(screen.queryByText('クリア！')).toBeNull();
    await wait(LEG_MS * 2 + 50);
    expect(screen.getByText('クリア！')).toBeTruthy();
    expect(screen.getByText('手数 2（目標 2）')).toBeTruthy();
  });

  it('never clears ch2-01 with its own IP as gateway', async () => {
    render(<LevelScreen level={ch2_01} onExit={() => {}} />);
    await put('192.168.1.10', 'デフォルトゲートウェイ');
    await wait((LEG_MS * 6 + HOLD_MS) * 2);
    expect(screen.queryByText('クリア！')).toBeNull();
    expect(within(goals()).getByText(/自分自身を指定してるよ/)).toBeTruthy();
  });

  it('marks where the packet stopped and the slot to look at', async () => {
    const { container } = render(<LevelScreen level={ch2_01} onExit={() => {}} />);
    await put('192.168.1.10', 'デフォルトゲートウェイ');
    await wait(100);
    expect(container.querySelector('[data-packet-stop="pc1"]')).not.toBeNull();
    expect(container.querySelector('[data-bubble="pc1"] .bubble-line.is-fault[data-field="gateway"]')).not.toBeNull();
  });

  it('clears the result when a card is removed', async () => {
    render(<LevelScreen level={ch1_01} onExit={() => {}} />);
    await put('192.168.1.20', 'IP アドレス');
    await put('255.255.255.0', 'サブネットマスク');
    await wait(LEG_MS * 2 + 50);
    expect(screen.getByText('クリア！')).toBeTruthy();
    await user().click(within(panel()).getByRole('button', { name: /外す（IP アドレス）/ }));
    expect(screen.queryByText('クリア！')).toBeNull();
  });
});

describe('App', () => {
  it('opens a level from the level select and goes back', async () => {
    render(<App />);
    await user().click(screen.getByRole('button', { name: /外の世界へ/ }));
    expect(screen.getByRole('region', { name: 'ゴール' })).toBeTruthy();
    await user().click(screen.getByRole('button', { name: 'レベル選択へ' }));
    expect(screen.getByRole('button', { name: /となりの PC と話そう/ })).toBeTruthy();
  });
});

describe('phone drawer', () => {
  const level = (c: HTMLElement) => c.querySelector('.level')!;
  it('starts closed and opens on card pick and device tap', async () => {
    const { container } = render(<LevelScreen level={ch2_01} onExit={() => {}} />);
    const u = user();
    expect(level(container).classList.contains('panel-open')).toBe(false);
    await u.click(within(hand()).getByRole('button', { name: /192\.168\.1\.1$/ }));
    expect(level(container).classList.contains('panel-open')).toBe(true);
    await u.click(within(panel()).getByRole('button', { name: '閉じる' }));
    expect(level(container).classList.contains('panel-open')).toBe(false);
    await u.click(screen.getByRole('button', { name: /^ルーター1（/ }));
    expect(level(container).classList.contains('panel-open')).toBe(true);
  });
});

describe('NAT', () => {
  it('shows the rewritten address while the packet leaves the router', async () => {
    render(<LevelScreen level={ch2_01} onExit={() => {}} />);
    await put('192.168.1.1$', 'デフォルトゲートウェイ');
    expect(screen.queryByText(/送信元 192\.168\.1\.10 → 203\.0\.113\.2/)).toBeNull();
    await wait(LEG_MS * 1.5);
    expect(screen.getByText(/送信元 192\.168\.1\.10 → 203\.0\.113\.2/)).toBeTruthy();
    await wait(LEG_MS * 3);
    expect(screen.queryByText(/送信元 192\.168\.1\.10 → 203\.0\.113\.2/)).toBeNull();
  });
});
