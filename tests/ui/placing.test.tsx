// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LevelScreen } from '../../src/ui/LevelScreen';
import { ch1_01 } from '../../src/levels/samples/ch1-01';

afterEach(cleanup);

const hand = () => screen.getByRole('region', { name: '手札' });
const panel = () => screen.getByRole('region', { name: '設定' });
const card = (value: string) => within(hand()).getByRole('button', { name: new RegExp(value.replace(/\./g, '\\.')) });
const slot = (label: string) => within(panel()).getByRole('button', { name: new RegExp(`^${label}`) });

describe('tap to place', () => {
  it('places a selected card into a matching slot', async () => {
    render(<LevelScreen level={ch1_01} onExit={() => {}} />);
    await userEvent.click(card('192.168.1.20'));
    await userEvent.click(slot('IP アドレス'));
    expect(slot('IP アドレス').textContent).toContain('192.168.1.20');
    expect(within(hand()).queryByRole('button', { name: /192\.168\.1\.20/ })).toBeNull();
  });

  it('marks slots that do not accept the selected card', async () => {
    render(<LevelScreen level={ch1_01} onExit={() => {}} />);
    await userEvent.click(card('255.255.255.0'));
    expect(slot('IP アドレス').getAttribute('data-accepts')).toBe('false');
    expect(slot('サブネットマスク').getAttribute('data-accepts')).toBe('true');
  });

  it('does not change a locked slot', async () => {
    render(<LevelScreen level={ch1_01} onExit={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: /^PC1（/ }));
    const locked = slot('IP アドレス');
    expect((locked as HTMLButtonElement).disabled).toBe(true);
    expect(locked.textContent).toContain('固定');
    expect(locked.textContent).toContain('192.168.1.10');
  });

  it('returns a placed card to the hand with remove', async () => {
    render(<LevelScreen level={ch1_01} onExit={() => {}} />);
    await userEvent.click(card('192.168.1.20'));
    await userEvent.click(slot('IP アドレス'));
    await userEvent.click(within(panel()).getByRole('button', { name: /外す/ }));
    expect(card('192.168.1.20')).toBeTruthy();
  });

  it('places a selected card by tapping a line in a bubble', async () => {
    const { container } = render(<LevelScreen level={ch1_01} onExit={() => {}} />);
    await userEvent.click(card('192.168.1.20'));
    await userEvent.click(screen.getByRole('button', { name: 'PC2 の IP アドレス：未設定' }));
    expect(container.querySelector('[data-bubble="pc2"] .bubble')?.textContent).toContain('192.168.1.20');
    expect(within(hand()).queryByRole('button', { name: /192\.168\.1\.20/ })).toBeNull();
  });

  it('does not offer locked bubble lines as buttons', () => {
    render(<LevelScreen level={ch1_01} onExit={() => {}} />);
    expect(screen.queryByRole('button', { name: /PC1 の IP アドレス/ })).toBeNull();
  });
});
