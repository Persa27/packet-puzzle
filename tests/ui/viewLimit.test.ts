import { describe, expect, it } from 'vitest';
import { MAX_VIEW, focusPoint, viewLimit } from '../../src/ui/useViewport';

describe('viewLimit', () => {
  it('keeps the wide view on a wide board', () => {
    expect(viewLimit(900, 600)).toEqual({ portrait: false, max: MAX_VIEW });
  });

  it('draws a phone board top to bottom even when the guide below leaves it nearly square', () => {
    const v = viewLimit(375, 420);
    expect(v.portrait).toBe(true);
    expect(v.max.w).toBe(560);
    // The view follows the board's shape, so nothing is wasted on empty margins.
    expect(v.max.h).toBeCloseTo((560 * 420) / 375);
  });

  it('treats a tall board as portrait at any width', () => {
    expect(viewLimit(700, 1000).portrait).toBe(true);
  });
});

describe('focusPoint', () => {
  const box = { minX: 0, minY: 0, maxX: 400, maxY: 1000 };
  it('centres an area that fits in the view', () => {
    expect(focusPoint(box, { w: 1300, h: 1200 }, 100)).toEqual({ x: 200, y: 500 });
  });

  it('starts at the top of an area taller than the view, so its first device is in sight', () => {
    expect(focusPoint(box, { w: 700, h: 600 }, 100)).toEqual({ x: 200, y: 200 });
  });

  it('starts at the left of an area wider than the view', () => {
    expect(focusPoint({ minX: 0, minY: 0, maxX: 2000, maxY: 100 }, { w: 1000, h: 800 }, 100).x).toBe(400);
  });
});

describe('focusPoint with a target', () => {
  it('centres on the target when the area does not fit, so the first thing to do is in sight', () => {
    const box = { minX: 0, minY: 0, maxX: 400, maxY: 1000 };
    expect(focusPoint(box, { w: 560, h: 600 }, 100, { x: 300, y: 700 })).toEqual({ x: 300, y: 700 });
  });

  it('still centres an area that fits, whatever the target', () => {
    const box = { minX: 0, minY: 0, maxX: 400, maxY: 400 };
    expect(focusPoint(box, { w: 1300, h: 900 }, 100, { x: 0, y: 0 })).toEqual({ x: 200, y: 200 });
  });
});
