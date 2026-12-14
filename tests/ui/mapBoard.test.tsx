// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { Board } from '../../src/ui/Board';
import { initialProgress } from '../../src/world/progress';
import { visibleScene } from '../../src/world/scene';
import { fixtureWorld } from '../world/fixture';

afterEach(cleanup);

const world = fixtureWorld();
const progress = { ...initialProgress(world), revealed: ['home', 'next', 'admin'] };
const scene = visibleScene(world, progress);
const board = (extra: Partial<Parameters<typeof Board>[0]> = {}) =>
  render(<Board scene={scene} entries={progress.entries} onSelectDevice={() => {}} {...extra} />);

describe('Board on the map', () => {
  it('draws offline devices greyed with a label', () => {
    const { container } = board({ offline: new Set(['far']) });
    const far = container.querySelector('[data-device="far"]')!;
    expect(far.classList.contains('is-offline')).toBe(true);
    expect(far.textContent).toContain('電源オフ');
  });

  it('marks opened devices and live links', () => {
    const { container } = board({ opened: new Set(['r1']), liveLinks: new Set(['r1|sw1']) });
    expect(container.querySelector('[data-device="r1"]')!.classList.contains('is-opened')).toBe(true);
    expect(container.querySelector('[data-link="r1|sw1"]')!.classList.contains('is-live')).toBe(true);
    expect(container.querySelector('[data-link="home|sw1"]')!.classList.contains('is-live')).toBe(false);
  });

  it('draws gateway arrows with their state', () => {
    const { container } = board({
      gateways: [
        { from: 'home', to: 'r1', state: 'ok' },
        { from: 'pc3', to: null, state: 'nobody' },
      ],
    });
    const ok = container.querySelector('[data-gateway-from="home"][data-gateway-state="ok"]')!;
    expect(ok.textContent).toContain('出口');
    expect(container.querySelector('[data-gateway-from="pc3"]')!.textContent).toContain('？');
  });

  it('names areas and hints at hidden ones', () => {
    const { container } = board({ areas: [{ name: 'area.home', devices: ['home', 'r1'] }], fogLinks: [{ from: 'r1', dx: 80, dy: 0 }] });
    expect(container.textContent).toContain('家の LAN');
    expect(container.querySelector('[data-fog="r1"]')!.textContent).toContain('？');
  });
});

describe('panning and zooming', () => {
  const box = (svg: Element) => svg.getAttribute('viewBox')!.split(' ').map(Number);

  it('zooms in on wheel up', () => {
    const { container } = board();
    const svg = container.querySelector('svg')!;
    const before = box(svg);
    fireEvent.wheel(svg, { deltaY: -100 });
    expect(box(svg)[2]!).toBeLessThan(before[2]!);
  });

  it('pans with a drag, but not from an input', () => {
    const { container } = board();
    const svg = container.querySelector('svg')!;
    const before = box(svg);
    fireEvent.pointerDown(svg, { pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(svg, { pointerId: 1, clientX: 150, clientY: 100 });
    fireEvent.pointerUp(svg, { pointerId: 1, clientX: 150, clientY: 100 });
    expect(box(svg)[0]!).toBeLessThan(before[0]!);

    const moved = box(svg);
    const input = container.querySelector('input')!;
    fireEvent.pointerDown(input, { pointerId: 2, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(svg, { pointerId: 2, clientX: 200, clientY: 100 });
    fireEvent.pointerUp(svg, { pointerId: 2 });
    expect(box(svg)).toEqual(moved);
  });
  it('stops a mouse drag whose button was released outside the board', () => {
    const { container } = board();
    const svg = container.querySelector('svg')!;
    fireEvent.pointerDown(svg, { pointerId: 1, pointerType: 'mouse', buttons: 1, clientX: 100, clientY: 100 });
    // The button comes up over the side panel: the board never hears pointerup.
    const before = box(svg);
    fireEvent.pointerMove(svg, { pointerId: 1, pointerType: 'mouse', buttons: 0, clientX: 180, clientY: 100 });
    expect(box(svg)).toEqual(before);
  });

  it('lets a tap on a device stay a tap: the board takes the pointer only once a drag starts', () => {
    // A captured pointer sends its click to the board, so the device would never hear it.
    const { container } = board();
    const svg = container.querySelector('svg')!;
    const capture = vi.fn();
    svg.setPointerCapture = capture;
    const device = container.querySelector('[data-device="home"]')!;
    fireEvent.pointerDown(device, { pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(svg, { pointerId: 1, clientX: 102, clientY: 101 });
    expect(capture).not.toHaveBeenCalled();
    fireEvent.pointerMove(svg, { pointerId: 1, clientX: 130, clientY: 100 });
    expect(capture).toHaveBeenCalledWith(1);
  });
});
