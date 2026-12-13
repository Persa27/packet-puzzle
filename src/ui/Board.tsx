import type { Level } from '../levels/schema';
import type { PlayState } from '../game/state';
import { deviceNetworks, networkColors } from '../game/subnets';
import { t } from '../i18n';
import type { DeviceKind } from '../sim/types';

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

export function Board({ level, state, onSelectDevice }: Props) {
  const pos = (id: string) => level.layout[id] ?? { x: 0, y: 0 };
  const points = level.network.devices.map((d) => pos(d.id));
  const minX = Math.min(...points.map((p) => p.x)) - PAD;
  const minY = Math.min(...points.map((p) => p.y)) - PAD;
  const maxX = Math.max(...points.map((p) => p.x)) + PAD;
  const maxY = Math.max(...points.map((p) => p.y)) + PAD;

  const nets = deviceNetworks(level, state);
  const colors = networkColors([...nets.values()].flat());

  return (
    <svg className="board" viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`} role="group" aria-label="network">
      {level.network.links.map((l, i) => {
        const a = pos(l.a.device);
        const b = pos(l.b.device);
        return <line key={i} data-link className="board-link" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
      })}
      {level.network.devices.map((d) => {
        const p = pos(d.id);
        const netColors = (nets.get(d.id) ?? []).map((k) => colors.get(k) ?? '');
        const selected = state.selectedDevice === d.id;
        const name = `${d.id.toUpperCase()}（${t(`device.${d.kind}`)}）`;
        return (
          <g
            key={d.id}
            data-device={d.id}
            data-net-color={netColors.join(' ')}
            role="button"
            tabIndex={0}
            aria-label={name}
            aria-pressed={selected}
            className={`board-device kind-${d.kind}${selected ? ' is-selected' : ''}`}
            transform={`translate(${p.x} ${p.y})`}
            onClick={() => onSelectDevice(d.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onSelectDevice(d.id);
            }}
          >
            {netColors.map((c, i) => (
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
      })}
    </svg>
  );
}
