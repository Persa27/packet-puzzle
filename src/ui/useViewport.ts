import { useEffect, useRef, useState, type PointerEvent, type WheelEvent } from 'react';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.5;
const FOCUS_MS = 450;
/** How far a pointer moves before a press counts as a drag rather than a tap. */
const DRAG_PX = 6;
const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));

/** Largest area shown at zoom 1, in board units: a bigger map is explored by panning. */
export const MAX_VIEW = { w: 1300, h: 860 };
/** The width shown on a portrait (phone) board, so devices stay big enough to tap. */
const PORTRAIT_W = 560;
/** Below this width the board is a phone's, drawn top to bottom whatever its height. */
const PHONE_W = 560;

/**
 * How a board of this size on screen is drawn: wide boards show up to MAX_VIEW; tall or phone-narrow
 * ones are drawn top to bottom, PORTRAIT_W wide and as tall as the board's own shape allows.
 */
export function viewLimit(width: number, height: number): { portrait: boolean; max: { w: number; h: number } } {
  const portrait = height > width * 1.2 || (width > 0 && width < PHONE_W);
  if (!portrait || width <= 0) return { portrait, max: MAX_VIEW };
  return { portrait, max: { w: PORTRAIT_W, h: (PORTRAIT_W * height) / width } };
}

/**
 * Where to centre the view to show an area: its centre when it fits. When it does not, the target (the
 * device the player has to reach) if given, else the area's start (top or left) with `margin` to spare.
 */
export function focusPoint(
  box: { minX: number; minY: number; maxX: number; maxY: number },
  view: { w: number; h: number },
  margin: number,
  target?: { x: number; y: number },
): { x: number; y: number } {
  const along = (min: number, max: number, size: number, aim: number | undefined) =>
    max - min + 2 * margin <= size ? (min + max) / 2 : (aim ?? min - margin + size / 2);
  return { x: along(box.minX, box.maxX, view.w, target?.x), y: along(box.minY, box.maxY, view.h, target?.y) };
}

/**
 * Pan and zoom over a base box: the wheel zooms, one pointer drags, two pointers pinch.
 * A drag that starts on an input or a button is left to that control.
 * The view keeps its own centre, so it does not jump when the base box grows.
 */
export function useViewport(base: Box, max: { w: number; h: number } = MAX_VIEW) {
  const [view, setView] = useState<{ zoom: number; centre: { x: number; y: number } | null }>({ zoom: 1, centre: null });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<number | null>(null);
  /** pointers that have moved far enough to be a drag; until then a press may still be a tap */
  const dragging = useRef(new Set<number>());
  const anim = useRef<number | null>(null);

  const w = Math.min(base.w, max.w) / view.zoom;
  const h = Math.min(base.h, max.h) / view.zoom;
  const cx = view.centre?.x ?? base.x + base.w / 2;
  const cy = view.centre?.y ?? base.y + base.h / 2;
  const viewBox = `${cx - w / 2} ${cy - h / 2} ${w} ${h}`;

  // Board units per screen pixel.
  const unit = (el: Element) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 ? w / r.width : 1;
  };

  const stopAnim = () => {
    if (anim.current !== null) cancelAnimationFrame(anim.current);
    anim.current = null;
  };
  useEffect(() => stopAnim, []);

  const handlers = {
    onWheel: (e: WheelEvent<SVGSVGElement>) => {
      stopAnim();
      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      setView((v) => ({ ...v, zoom: clampZoom(v.zoom * factor) }));
    },
    onPointerDown: (e: PointerEvent<SVGSVGElement>) => {
      if ((e.target as Element).closest?.('input, button')) return;
      stopAnim();
      // No capture yet: a captured pointer sends its click to the board, and a tap on a device would be lost.
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      pinch.current = null;
    },
    onPointerMove: (e: PointerEvent<SVGSVGElement>) => {
      const last = pointers.current.get(e.pointerId);
      if (!last) return;
      // A mouse whose button came up somewhere we did not hear about is no longer dragging.
      if (e.pointerType === 'mouse' && e.buttons === 0) {
        pointers.current.delete(e.pointerId);
        dragging.current.delete(e.pointerId);
        return;
      }
      const now = { x: e.clientX, y: e.clientY };
      if (!dragging.current.has(e.pointerId)) {
        if (Math.hypot(now.x - last.x, now.y - last.y) < DRAG_PX) return;
        dragging.current.add(e.pointerId);
        // A drag now: keep getting this pointer's moves and its release even outside the board.
        e.currentTarget.setPointerCapture?.(e.pointerId);
      }
      pointers.current.set(e.pointerId, now);
      if (pointers.current.size >= 2) {
        const [a, b] = [...pointers.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch.current !== null && pinch.current > 0) {
          const ratio = dist / pinch.current;
          setView((v) => ({ ...v, zoom: clampZoom(v.zoom * ratio) }));
        }
        pinch.current = dist;
        return;
      }
      const u = unit(e.currentTarget);
      setView((v) => ({ ...v, centre: { x: cx - (now.x - last.x) * u, y: cy - (now.y - last.y) * u } }));
    },
    onPointerUp: (e: PointerEvent<SVGSVGElement>) => {
      pointers.current.delete(e.pointerId);
      dragging.current.delete(e.pointerId);
      pinch.current = null;
    },
    onLostPointerCapture: (e: PointerEvent<SVGSVGElement>) => {
      pointers.current.delete(e.pointerId);
      dragging.current.delete(e.pointerId);
      pinch.current = null;
    },
    onPointerCancel: (e: PointerEvent<SVGSVGElement>) => {
      pointers.current.delete(e.pointerId);
      dragging.current.delete(e.pointerId);
      pinch.current = null;
    },
  };

  /** Eases the view so (x, y) is in the middle. */
  const focus = (x: number, y: number) => {
    stopAnim();
    const to = { x, y };
    if (typeof requestAnimationFrame === 'undefined') {
      setView((v) => ({ ...v, centre: to }));
      return;
    }
    const start = performance.now();
    const from = { x: cx, y: cy };
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / FOCUS_MS);
      const ease = 1 - (1 - k) ** 3;
      setView((v) => ({ ...v, centre: { x: from.x + (to.x - from.x) * ease, y: from.y + (to.y - from.y) * ease } }));
      anim.current = k < 1 ? requestAnimationFrame(step) : null;
    };
    anim.current = requestAnimationFrame(step);
  };

  return { viewBox, handlers, focus };
}
