// @vitest-environment jsdom
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, cleanup, within, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LevelScreen } from '../../src/ui/LevelScreen';
import { ch1_01 } from '../../src/levels/samples/ch1-01';
import { LEG_MS } from '../../src/game/packet';

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const user = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
const panel = () => screen.getByRole('region', { name: '設定' });
const goals = () => screen.getByRole('region', { name: 'ゴール' });
const box = (n: number, root: HTMLElement = panel()) =>
  within(root).getByRole('textbox', { name: `PC2 の IP アドレス 第${n}オクテット` }) as HTMLInputElement;

describe('octet input', () => {
  it('offers only the blank boxes and clears after typing them', async () => {
    render(<LevelScreen level={ch1_01} onExit={() => {}} />);
    expect(within(panel()).queryByRole('textbox', { name: /第1オクテット/ })).toBeNull();
    expect(within(panel()).queryByRole('textbox', { name: /第2オクテット/ })).toBeNull();
    expect(box(3).inputMode).toBe('numeric');
    const u = user();
    await u.type(box(3), '1');
    await u.type(box(4), '20');
    await act(() => vi.advanceTimersByTime(LEG_MS * 2 + 50));
    expect(screen.getByText('クリア！')).toBeTruthy();
    expect(screen.getByText('手数 2（目標 2）')).toBeTruthy();
  });

  it('marks a number above 255 and keeps the goal unmet', async () => {
    render(<LevelScreen level={ch1_01} onExit={() => {}} />);
    const u = user();
    await u.type(box(3), '300');
    await u.type(box(4), '20');
    expect(box(3).getAttribute('aria-invalid')).toBe('true');
    expect(box(4).getAttribute('aria-invalid')).toBe('false');
    expect(within(goals()).getByText('未達成')).toBeTruthy();
  });

  it('moves to the next box on a dot', async () => {
    render(<LevelScreen level={ch1_01} onExit={() => {}} />);
    await user().type(box(3), '1.');
    expect(box(3).value).toBe('1');
    expect(document.activeElement).toBe(box(4));
  });

  it('fills both boxes when a whole address is pasted', async () => {
    render(<LevelScreen level={ch1_01} onExit={() => {}} />);
    const u = user();
    await u.click(box(3));
    await u.paste('192.168.1.20');
    expect(box(3).value).toBe('1');
    expect(box(4).value).toBe('20');
  });

  it('shares the value between the bubble and the panel', async () => {
    const { container } = render(<LevelScreen level={ch1_01} onExit={() => {}} />);
    const bubble = container.querySelector('[data-bubble="pc2"]') as HTMLElement;
    await user().type(box(3, bubble), '7');
    expect(box(3).value).toBe('7');
  });

  it('has no hand of cards', () => {
    const { container } = render(<LevelScreen level={ch1_01} onExit={() => {}} />);
    expect(screen.queryByRole('region', { name: '手札' })).toBeNull();
    expect(container.querySelector('.card')).toBeNull();
  });

  it('says the destination has no address yet and points at its ip', () => {
    const { container } = render(<LevelScreen level={ch1_01} onExit={() => {}} />);
    expect(within(goals()).getByText(/宛先の機器にまだ正しい住所/)).toBeTruthy();
    expect(within(goals()).getByText(/PC1 → PC2/)).toBeTruthy();
    expect(container.querySelector('[data-bubble="pc2"] .is-fault[data-field="ip"]')).not.toBeNull();
  });
});
