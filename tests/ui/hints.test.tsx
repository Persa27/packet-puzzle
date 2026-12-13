// @vitest-environment jsdom
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, cleanup, within, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LevelScreen } from '../../src/ui/LevelScreen';
import { ch1_01 } from '../../src/levels/samples/ch1-01';
import { ch2_01 } from '../../src/levels/samples/ch2-01';
import { LEG_MS } from '../../src/game/packet';

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
const user = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
const hints = () => screen.getByRole('region', { name: 'ピコのヒント' });

describe('hints', () => {
  it('opens three steps one at a time: where, concept, answer', async () => {
    render(<LevelScreen level={ch2_01} onExit={() => {}} />);
    const u = user();
    expect(within(hints()).queryByText(/未設定だよ/)).toBeNull();

    await u.click(within(hints()).getByRole('button', { name: 'ヒントを見る' }));
    expect(within(hints()).getByText(/ゲートウェイ」が未設定だよ/)).toBeTruthy();

    await u.click(within(hints()).getByRole('button', { name: 'もう少し教えて' }));
    expect(within(hints()).getByText(/内側と外側で 2 つの住所/)).toBeTruthy();

    await u.click(within(hints()).getByRole('button', { name: '答えを見る' }));
    expect(within(hints()).getByText(/ゲートウェイに 192\.168\.1\.1 を置こう/)).toBeTruthy();
    expect(within(hints()).queryByRole('button')).toBeNull();
  });

  it('the header hint button opens the phone drawer and the first step', async () => {
    const { container } = render(<LevelScreen level={ch2_01} onExit={() => {}} />);
    await user().click(screen.getByRole('button', { name: 'ヒント' }));
    expect(container.querySelector('.level')!.classList.contains('panel-open')).toBe(true);
    expect(within(hints()).getByText(/ゲートウェイ」が未設定だよ/)).toBeTruthy();
  });
});

describe('clear explanation', () => {
  it('explains why the packet got through', async () => {
    render(<LevelScreen level={ch1_01} onExit={() => {}} />);
    const u = user();
    const hand = screen.getByRole('region', { name: '手札' });
    const panel = screen.getByRole('region', { name: '設定' });
    await u.click(within(hand).getByRole('button', { name: /192\.168\.1\.20/ }));
    await u.click(within(panel).getByRole('button', { name: /^IP アドレス/ }));
    await u.click(within(hand).getByRole('button', { name: /255\.255\.255\.0/ }));
    await u.click(within(panel).getByRole('button', { name: /^サブネットマスク/ }));
    await act(() => vi.advanceTimersByTime(LEG_MS * 2 + 50));
    const banner = document.querySelector('.clear-banner') as HTMLElement;
    expect(within(banner).getByText('なぜ届いた？')).toBeTruthy();
    expect(within(banner).getByText(/前から 3 つの数字が同じ/)).toBeTruthy();
  });
});
