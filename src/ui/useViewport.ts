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
const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));

/**
 * Pan and zoom over a base box: the wheel zooms, one pointer drags, two pointers pinch.
 * A drag that starts on an input or a button is left to that control.
 */
export function useViewport(base: Box) {
  const [view, setView] = useState({ zoom: 1, dx: 0, dy: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<number | null>(null);
  const anim = useRef<number | null>(null);

  const w = base.w / view.zoom;
  const h = base.h / view.zoom;
  const cx = base.x + base.w / 2 + view.dx;
  const cy = base.y + base.h / 2 + view.dy;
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
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      pinch.current = null;
    },
    onPointerMove: (e: PointerEvent<SVGSVGElement>) => {
      const last = pointers.current.get(e.pointerId);
      if (!last) return;
      const now = { x: e.clientX, y: e.clientY };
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
      setView((v) => ({ ...v, dx: v.dx - (now.x - last.x) * u, dy: v.dy - (now.y - last.y) * u }));
    },
    onPointerUp: (e: PointerEvent<SVGSVGElement>) => {
      pointers.current.delete(e.pointerId);
      pinch.current = null;
    },
    onPointerCancel: (e: PointerEvent<SVGSVGElement>) => {
      pointers.current.delete(e.pointerId);
      pinch.current = null;
    },
  };

  /** Eases the view so (x, y) is in the middle. */
  const focus = (x: number, y: number) => {
    stopAnim();
    const to = { dx: x - (base.x + base.w / 2), dy: y - (base.y + base.h / 2) };
    if (typeof requestAnimationFrame === 'undefined') {
      setView((v) => ({ ...v, ...to }));
      return;
    }
    const start = performance.now();
    let from: { dx: number; dy: number } | null = null;
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / FOCUS_MS);
      const ease = 1 - (1 - k) ** 3;
      setView((v) => {
        from ??= { dx: v.dx, dy: v.dy };
        return { ...v, dx: from.dx + (to.dx - from.dx) * ease, dy: from.dy + (to.dy - from.dy) * ease };
      });
      anim.current = k < 1 ? requestAnimationFrame(step) : null;
    };
    anim.current = requestAnimationFrame(step);
  };

  return { viewBox, handlers, focus };
}
