import { useEffect, useRef, useState } from 'react';
import type { Level } from '../levels/schema';
import type { PlayState } from '../game/state';
import { deviceNetworks, networkColors } from '../game/subnets';
import { t } from '../i18n';
import type { Device, DeviceKind } from '../sim/types';
import { useDroppable } from '@dnd-kit/core';
import { deviceKey } from './dnd';

interface Props {
  level: Level;
  state: PlayState;
  onSelectDevice: (id: string) => void;
}

const PAD = 90;
const KIND_GLYPH: Record<DeviceKind, string> = {
  pc: 'PC',
  server: 'SV',
  router: 'RT',
  switch: 'SW',
  internet: 'NET',
  camera: 'CAM',
};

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
  const points = level.network.devices.map((d) => pos(d.id));
  const minX = Math.min(...points.map((p) => p.x)) - PAD;
  const minY = Math.min(...points.map((p) => p.y)) - PAD;
  const maxX = Math.max(...points.map((p) => p.x)) + PAD;
  const maxY = Math.max(...points.map((p) => p.y)) + PAD;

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
          onSelect={onSelectDevice}
        />
      ))}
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
  const name = `${d.id.toUpperCase()}（${t(`device.${d.kind}`)}）`;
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
        x={-46}
        y={-46}
        width={92}
        height={120}
      />
      {colors.map((c, i) => (
        <circle key={i} className="net-ring" r={44 + i * 7} fill="none" stroke={c} />
      ))}
      <rect className="device-body" x={-34} y={-26} width={68} height={52} rx={14} />
      <text className="device-glyph" y={4} textAnchor="middle">
        {KIND_GLYPH[d.kind]}
      </text>
      <text className="device-label" y={64} textAnchor="middle">
        {d.id.toUpperCase()}
      </text>
    </g>
  );
}
