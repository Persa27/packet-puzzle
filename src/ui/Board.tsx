import { useEffect, useRef, useState } from 'react';
import type { Level } from '../levels/schema';
import type { PlayState } from '../game/state';
import { deviceNetworks, networkColors } from '../game/subnets';
import { bubbleInfo, type BubbleBlock } from '../game/slots';
import { deviceName, t } from '../i18n';
import type { Device } from '../sim/types';
import { useDroppable } from '@dnd-kit/core';
import { deviceKey } from './dnd';

interface Props {
  level: Level;
  state: PlayState;
  onSelectDevice: (id: string) => void;
}

const PAD = 90;
/** Room for the speech bubbles: above the devices, or to their right when the board is drawn vertically. */
const BUBBLE_W = 240;
const BUBBLE_H = 180;

/** Rough text width for the device box: full-width characters are wider than ASCII. */
function boxWidth(name: string): number {
  let w = 0;
  for (const ch of name) w += ch.charCodeAt(0) > 0xff ? 15 : 9.5;
  return Math.max(68, Math.round(w) + 26);
}

/** True when the element is taller than wide (phone portrait). Tracks resizes where supported. */
function usePortrait() {
  const ref = useRef<SVGSVGElement>(null);
  const [portrait, setPortrait] = useState(false);
  useEffect(() => {
    const el = ref.current?.parentElement;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setPortrait(el.clientHeight > el.clientWidth * 1.2));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, portrait] as const;
}

export function Board({ level, state, onSelectDevice }: Props) {
  const [svgRef, portrait] = usePortrait();
  const raw = (id: string) => level.layout[id] ?? { x: 0, y: 0 };
  const xs = level.network.devices.map((d) => raw(d.id).x);
  const ys = level.network.devices.map((d) => raw(d.id).y);
  // A sideways level on a portrait screen is drawn top to bottom, so devices stay big enough to tap.
  const transpose = portrait && Math.max(...xs) - Math.min(...xs) > Math.max(...ys) - Math.min(...ys);
  const pos = (id: string) => {
    const p = raw(id);
    return transpose ? { x: p.y, y: p.x } : p;
  };
  // Bubbles are shown by default; tapping a device hides or shows its bubble.
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set());
  const info = new Map(level.network.devices.map((d) => [d.id, bubbleInfo(level, state, d.id)]));
  const bubbles = new Map([...info].map(([id, b]) => [id, hidden.has(id) ? [] : b]));
  // Horizontal boards alternate bubbles above and below, so neighbours never collide.
  // Vertical boards (phone) put them all on the right, where there is room.
  const sides = new Map<string, Side>();
  level.network.devices
    // Sides come from every device that can have a bubble, so hiding one does not move the others.
    .filter((d) => (info.get(d.id) ?? []).length > 0)
    .sort((a, b) => (transpose ? pos(a.id).y - pos(b.id).y : pos(a.id).x - pos(b.id).x))
    .forEach((d, i) => sides.set(d.id, transpose ? 'right' : i % 2 === 0 ? 'top' : 'bottom'));
  const used = new Set([...sides].filter(([id]) => !hidden.has(id)).map(([, side]) => side));

  const points = level.network.devices.map((d) => pos(d.id));
  const across = used.has('top') || used.has('bottom') ? BUBBLE_W / 2 - PAD + 10 : 0;
  const minX = Math.min(...points.map((p) => p.x)) - PAD - across;
  const minY = Math.min(...points.map((p) => p.y)) - PAD - (used.has('top') ? BUBBLE_H - 50 : 0);
  const maxX = Math.max(...points.map((p) => p.x)) + PAD + (used.has('right') ? BUBBLE_W - 20 : across);
  const maxY = Math.max(...points.map((p) => p.y)) + PAD + (used.has('bottom') ? BUBBLE_H - 50 : 0);

  const onTap = (id: string) => {
    setHidden((h) => {
      const next = new Set(h);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    onSelectDevice(id);
  };

  const nets = deviceNetworks(level, state);
  const colors = networkColors([...nets.values()].flat());

  return (
    <svg ref={svgRef} className="board" viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`} role="group" aria-label={t('ui.board')}>
      {level.network.links.map((l, i) => {
        const a = pos(l.a.device);
        const b = pos(l.b.device);
        return <line key={i} data-link className="board-link" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
      })}
      {level.network.devices.map((d) => (
        <DeviceNode
          key={d.id}
          device={d}
          pos={pos(d.id)}
          colors={(nets.get(d.id) ?? []).map((k) => colors.get(k) ?? '')}
          selected={state.selectedDevice === d.id}
          onSelect={onTap}
        />
      ))}
      {/* Bubbles go last so they are drawn over links and neighbouring devices. */}
      {level.network.devices.map((d, i) => {
        const blocks = bubbles.get(d.id) ?? [];
        if (blocks.length === 0) return null;
        const p = pos(d.id);
        const color = (nets.get(d.id) ?? []).map((k) => colors.get(k)).find(Boolean);
        return <Bubble key={d.id} device={d} blocks={blocks} x={p.x} y={p.y} side={sides.get(d.id) ?? 'top'} index={i} color={color} />;
      })}
    </svg>
  );
}

interface NodeProps {
  device: Device;
  pos: { x: number; y: number };
  colors: string[];
  selected: boolean;
  onSelect: (id: string) => void;
}

function DeviceNode({ device: d, pos: p, colors, selected, onSelect }: NodeProps) {
  const droppable = d.kind !== 'switch' && d.kind !== 'internet';
  const { setNodeRef, isOver } = useDroppable({ id: deviceKey(d.id), disabled: !droppable });
  const label = deviceName(d.id, d.kind);
  const name = label === t(`device.${d.kind}`) ? label : `${label}（${t(`device.${d.kind}`)}）`;
  const w = boxWidth(label);
  return (
    <g
      data-device={d.id}
      data-net-color={colors.join(' ')}
      role="button"
      tabIndex={0}
      aria-label={name}
      aria-pressed={selected}
      className={`board-device kind-${d.kind}${selected ? ' is-selected' : ''}${isOver ? ' is-over' : ''}`}
      transform={`translate(${p.x} ${p.y})`}
      onClick={() => onSelect(d.id)}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
          e.preventDefault();
          onSelect(d.id);
        }
      }}
    >
      {/* Drop target. It sits inside the <g>: dnd-kit undoes an element's own CSS transform when
          measuring, and the <g>'s translate() counts as one, which would put the target at the origin. */}
      <rect
        ref={(el) => setNodeRef(el as unknown as HTMLElement | null)}
        className="device-hit"
        x={-w / 2 - 12}
        y={-40}
        width={w + 24}
        height={80}
      />
      {colors.map((c, i) => {
        const g = 9 + i * 8;
        return (
          <rect key={i} className="net-ring" x={-w / 2 - g} y={-26 - g} width={w + g * 2} height={52 + g * 2} rx={14 + g} fill="none" stroke={c} />
        );
      })}
      <rect className="device-body" x={-w / 2} y={-26} width={w} height={52} rx={14} />
      <text className="device-name" y={5} textAnchor="middle">
        {label}
      </text>
    </g>
  );
}

type Side = 'top' | 'bottom' | 'right';

interface BubbleProps {
  device: Device;
  blocks: BubbleBlock[];
  x: number;
  y: number;
  side: Side;
  index: number;
  color: string | undefined;
}

/** A gently floating speech bubble with the device's network settings. Not clickable: taps go to the device. */
function Bubble({ device, blocks, x, y, side, index, color }: BubbleProps) {
  const w = boxWidth(deviceName(device.id, device.kind));
  const box =
    side === 'top'
      ? { x: x - BUBBLE_W / 2, y: y - 40 - BUBBLE_H, w: BUBBLE_W, h: BUBBLE_H }
      : side === 'bottom'
        ? { x: x - BUBBLE_W / 2, y: y + 40, w: BUBBLE_W, h: BUBBLE_H }
        : { x: x + w / 2 + 16, y: y - BUBBLE_H / 2, w: BUBBLE_W, h: BUBBLE_H };
  const titled = device.kind === 'router';
  return (
    <foreignObject className="bubble-slot" data-bubble={device.id} x={box.x} y={box.y} width={box.w} height={box.h}>
      <div className={`bubble-wrap side-${side}`}>
        <div
          className="bubble"
          style={{ animationDelay: `${-index * 0.9}s`, ...(color ? { ['--bubble-accent' as string]: color } : {}) }}
        >
          {blocks.map((b) => (
            <div key={b.iface} className="bubble-block">
              {titled && <div className="bubble-iface">{t(`iface.${b.iface}`) === `iface.${b.iface}` ? b.iface : t(`iface.${b.iface}`)}</div>}
              {b.lines.map(([field, value]) =>
                field === 'dhcp' ? (
                  <div key={field} className="bubble-line">
                    <span className="bubble-value">{t('bubble.dhcp')}</span>
                  </div>
                ) : (
                  <div key={field} className="bubble-line">
                    <span className="bubble-label">{t(`bubble.${field}`)}</span>
                    <span className={value === null ? 'bubble-value is-unset' : 'bubble-value'}>{value ?? t('bubble.unset')}</span>
                  </div>
                ),
              )}
            </div>
          ))}
        </div>
      </div>
    </foreignObject>
  );
}
