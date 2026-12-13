// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Board } from '../../src/ui/Board';
import { initialState, place } from '../../src/game/state';
import { ch1_01 } from '../../src/levels/samples/ch1-01';

afterEach(cleanup);

function placed() {
  let s = initialState(ch1_01);
  for (const [card, field] of [['ip-1-20', 'ip'], ['mask-24', 'mask']] as const) {
    const r = place(ch1_01, s, card, { device: 'pc2', iface: 'eth0', field });
    if (!r.ok) throw new Error();
    s = r.state;
  }
  return s;
}

describe('Board', () => {
  it('draws devices and links', () => {
    const { container } = render(<Board level={ch1_01} state={initialState(ch1_01)} onSelectDevice={() => {}} />);
    expect(container.querySelectorAll('[data-device]')).toHaveLength(3);
    expect(container.querySelectorAll('line[data-link]')).toHaveLength(2);
  });

  it('reports device clicks and marks the selected device', async () => {
    const onSelect = vi.fn();
    render(<Board level={ch1_01} state={initialState(ch1_01)} onSelectDevice={onSelect} />);
    await userEvent.click(screen.getByRole('button', { name: /PC1/ }));
    expect(onSelect).toHaveBeenCalledWith('pc1');
    expect(screen.getByRole('button', { name: /PC2/ }).getAttribute('aria-pressed')).toBe('true');
  });

  it('colors devices in the same network alike', () => {
    const { container } = render(<Board level={ch1_01} state={placed()} onSelectDevice={() => {}} />);
    const color = (id: string) => container.querySelector(`[data-device="${id}"]`)!.getAttribute('data-net-color');
    expect(color('pc1')).toBeTruthy();
    expect(color('pc2')).toBe(color('pc1'));
  });

  it('draws a device that has no layout position', () => {
    const level = { ...ch1_01, layout: { pc1: { x: 0, y: 0 }, sw: { x: 100, y: 0 } } };
    const { container } = render(<Board level={level} state={initialState(level)} onSelectDevice={() => {}} />);
    expect(container.querySelector('[data-device="pc2"]')).not.toBeNull();
  });
});
