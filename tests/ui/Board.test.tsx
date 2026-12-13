// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Board } from '../../src/ui/Board';
import { initialState, setOctet } from '../../src/game/state';
import { ch1_01 } from '../../src/levels/samples/ch1-01';
import { ch2_01 } from '../../src/levels/samples/ch2-01';

afterEach(cleanup);

function placed() {
  const ip = { device: 'pc2', iface: 'eth0', field: 'ip' } as const;
  return setOctet(ch1_01.inputs, setOctet(ch1_01.inputs, initialState(ch1_01), ip, 2, '1'), ip, 3, '20');
}

describe('Board', () => {
  it('draws devices and links', () => {
    const { container } = render(<Board scene={ch1_01} entries={initialState(ch1_01).entries} onSelectDevice={() => {}} />);
    expect(container.querySelectorAll('[data-device]')).toHaveLength(3);
    expect(container.querySelectorAll('line[data-link]')).toHaveLength(2);
  });

  it('reports device clicks and marks the selected device', async () => {
    const onSelect = vi.fn();
    render(<Board scene={ch1_01} entries={initialState(ch1_01).entries} selected="pc2" onSelectDevice={onSelect} />);
    await userEvent.click(screen.getByRole('button', { name: /^PC1（/ }));
    expect(onSelect).toHaveBeenCalledWith('pc1');
    expect(screen.getByRole('button', { name: /^PC2（/ }).getAttribute('aria-pressed')).toBe('true');
  });

  it('colors devices in the same network alike', () => {
    const { container } = render(<Board scene={ch1_01} entries={placed().entries} onSelectDevice={() => {}} />);
    const color = (id: string) => container.querySelector(`[data-device="${id}"]`)!.getAttribute('data-net-color');
    expect(color('pc1')).toBeTruthy();
    expect(color('pc2')).toBe(color('pc1'));
  });

  it('draws a device that has no layout position', () => {
    const level = { ...ch1_01, layout: { pc1: { x: 0, y: 0 }, sw: { x: 100, y: 0 } } };
    const { container } = render(<Board scene={level} entries={initialState(level).entries} onSelectDevice={() => {}} />);
    expect(container.querySelector('[data-device="pc2"]')).not.toBeNull();
  });

  it('names devices in Japanese', () => {
    render(<Board scene={ch2_01} entries={initialState(ch2_01).entries} onSelectDevice={() => {}} />);
    for (const name of ['PC1', 'ルーター1', 'インターネット', 'サーバー']) {
      expect(screen.getByRole("button", { name: new RegExp(`^${name}(（|$)`) })).toBeTruthy();
    }
  });

  it('shows network bubbles by default and toggles one with its eye button', async () => {
    const { container } = render(<Board scene={ch1_01} entries={initialState(ch1_01).entries} onSelectDevice={() => {}} />);
    const bubble = (id: string) => container.querySelector(`[data-bubble="${id}"] .bubble`);
    expect(bubble('pc1')?.textContent).toContain('192.168.1.10');
    expect(bubble('pc2')?.textContent).toContain('未設定');
    expect(container.querySelector('[data-bubble="sw"]')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'PC1 の吹き出しを隠す' }));
    expect(bubble('pc1')).toBeNull();
    expect(bubble('pc2')).not.toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'PC1 の吹き出しを表示' }));
    expect(bubble('pc1')).not.toBeNull();
  });

  it('does not hide a bubble when its device is tapped', async () => {
    const { container } = render(<Board scene={ch1_01} entries={initialState(ch1_01).entries} onSelectDevice={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: /^PC1（/ }));
    expect(container.querySelector('[data-bubble="pc1"] .bubble')).not.toBeNull();
  });
});

describe('bubble sides', () => {
  it('alternates above and below, and keeps each side when another bubble is hidden', async () => {
    const { container } = render(<Board scene={ch2_01} entries={initialState(ch2_01).entries} onSelectDevice={() => {}} />);
    const side = (id: string) => container.querySelector(`[data-bubble="${id}"] .bubble-wrap`)?.className;
    expect([side('pc1'), side('r1'), side('internet'), side('server')]).toEqual([
      'bubble-wrap side-top', 'bubble-wrap side-bottom', 'bubble-wrap side-top', 'bubble-wrap side-bottom',
    ]);
    await userEvent.click(screen.getByRole('button', { name: 'PC1 の吹き出しを隠す' }));
    expect(side('r1')).toBe('bubble-wrap side-bottom');
    expect(side('internet')).toBe('bubble-wrap side-top');
  });
});

describe('internet bubble', () => {
  it('names each window of the internet by the device it faces', () => {
    const { container } = render(<Board scene={ch2_01} entries={initialState(ch2_01).entries} onSelectDevice={() => {}} />);
    const text = container.querySelector('[data-bubble="internet"] .bubble')?.textContent ?? '';
    expect(text).toContain('ルーター1側の窓口');
    expect(text).toContain('サーバー側の窓口');
  });
});
