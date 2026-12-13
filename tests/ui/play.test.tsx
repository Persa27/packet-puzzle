// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../src/ui/App';
import { LevelScreen } from '../../src/ui/LevelScreen';
import { ch1_01 } from '../../src/levels/samples/ch1-01';
import { ch2_01 } from '../../src/levels/samples/ch2-01';

afterEach(cleanup);

const goals = () => screen.getByRole('region', { name: 'ゴール' });
const hand = () => screen.getByRole('region', { name: '手札' });
const panel = () => screen.getByRole('region', { name: '設定' });
const send = () => userEvent.click(screen.getByRole('button', { name: '送信' }));
async function put(value: string, slotLabel: string) {
  await userEvent.click(within(hand()).getByRole('button', { name: new RegExp(value.replace(/\./g, '\\.')) }));
  await userEvent.click(within(panel()).getByRole('button', { name: new RegExp(`^${slotLabel}`) }));
}

describe('playing a level', () => {
  it('shows goals as not sent before sending', () => {
    render(<LevelScreen level={ch1_01} onExit={() => {}} />);
    expect(within(goals()).getByText(/PC1 → 192\.168\.1\.20/)).toBeTruthy();
    expect(within(goals()).getByText('送信して確かめよう')).toBeTruthy();
    expect(within(goals()).getByText('ping')).toBeTruthy();
  });

  it('sending with empty slots shows an unmet goal and a reason', async () => {
    render(<LevelScreen level={ch1_01} onExit={() => {}} />);
    await send();
    expect(within(goals()).getByText('未達成')).toBeTruthy();
    expect(within(goals()).getByText(/相手が見つからないみたい/)).toBeTruthy();
    expect(screen.queryByText('クリア！')).toBeNull();
  });

  it('clears ch1-01 with the right two cards', async () => {
    render(<LevelScreen level={ch1_01} onExit={() => {}} />);
    await put('192.168.1.20', 'IP アドレス');
    await put('255.255.255.0', 'サブネットマスク');
    await send();
    expect(screen.getByText('クリア！')).toBeTruthy();
    expect(screen.getByText('手数 2（目標 2）')).toBeTruthy();
  });

  it('does not clear ch2-01 with its own IP as gateway', async () => {
    render(<LevelScreen level={ch2_01} onExit={() => {}} />);
    await put('192.168.1.10', 'デフォルトゲートウェイ');
    await send();
    expect(screen.queryByText('クリア！')).toBeNull();
    expect(within(goals()).getByText(/自分自身を指定してるよ/)).toBeTruthy();
  });
});

describe('App', () => {
  it('opens a level from the level select and goes back', async () => {
    render(<App />);
    await userEvent.click(screen.getByRole('button', { name: /外の世界へ/ }));
    expect(screen.getByRole('region', { name: 'ゴール' })).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'レベル選択へ' }));
    expect(screen.getByRole('button', { name: /となりの PC と話そう/ })).toBeTruthy();
  });
});

describe('phone drawer', () => {
  const level = (c: HTMLElement) => c.querySelector('.level')!;
  it('starts closed and opens on card pick, device tap and send', async () => {
    const { container } = render(<LevelScreen level={ch2_01} onExit={() => {}} />);
    expect(level(container).classList.contains('panel-open')).toBe(false);
    await userEvent.click(within(hand()).getByRole('button', { name: /192\.168\.1\.1$/ }));
    expect(level(container).classList.contains('panel-open')).toBe(true);
    await userEvent.click(within(panel()).getByRole('button', { name: '閉じる' }));
    expect(level(container).classList.contains('panel-open')).toBe(false);
    await userEvent.click(screen.getByRole('button', { name: /^ルーター1（/ }));
    expect(level(container).classList.contains('panel-open')).toBe(true);
    await userEvent.click(within(panel()).getByRole('button', { name: '閉じる' }));
    await send();
    expect(level(container).classList.contains('panel-open')).toBe(true);
  });
});

describe('results after an edit', () => {
  it('clears the result when a card is removed', async () => {
    render(<LevelScreen level={ch1_01} onExit={() => {}} />);
    await put('192.168.1.20', 'IP アドレス');
    await put('255.255.255.0', 'サブネットマスク');
    await send();
    expect(screen.getByText('クリア！')).toBeTruthy();
    await userEvent.click(within(panel()).getByRole('button', { name: /外す（IP アドレス）/ }));
    expect(screen.queryByText('クリア！')).toBeNull();
    expect(within(goals()).getByText('送信して確かめよう')).toBeTruthy();
  });
});
