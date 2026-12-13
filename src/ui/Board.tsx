import { useEffect, useRef, useState } from 'react';
import type { Level } from '../levels/schema';
import type { PlayState } from '../game/state';
import { deviceNetworks, networkColors } from '../game/subnets';
import { bubbleInfo, type BubbleBlock, type BubbleLine } from '../game/slots';
import type { Card } from '../levels/schema';
import { LEG_MS, packetAt, runDuration, type PacketRun } from '../game/packet';
import { deviceName, t } from '../i18n';
import type { Device, SlotRef } from '../sim/types';
import { useDroppable } from '@dnd-kit/core';
import { bubbleKey, deviceKey } from './dnd';

interface Props {
  level: Level;
  state: PlayState;
  onSelectDevice: (id: string) => void;
  /** a line in a bubble was tapped (tap-to-place) */
  onSlot?: (ref: SlotRef) => void;
  /** the card picked in the hand, to light up the bubble lines it fits */
  selectedCard?: Card | null;
  /** packet routes to animate, one per goal */
  runs?: PacketRun[];
  /** called once per goal when its packet first arrives (reach goal) or stops (block goal) */
  onMilestone?: (runs: PacketRun[], goal: number) => void;
  /** slots to blink: the likely cause of a stopped packet */
  faults?: SlotRef[];
}

const PAD = 90;
/** Room for the speech bubbles: above the devices, or to their right when the board is drawn vertically. */
const BUBBLE_W = 240;
const BUBBLE_H = 180;
/** How many legs the NAT tag stays up after the packet passes the router. */
const NAT_LEGS = 2.2;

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

export function Board({ level, state, onSelectDevice, onSlot, selectedCard = null, runs = [], onMilestone, faults = [] }: Props) {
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
  // Bubbles are shown by default; each has an eye button that folds it away and back.
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set());
  const info = new Map(level.network.devices.map((d) => [d.id, bubbleInfo(level, state, d.id)]));
  // Horizontal boards alternate bubbles above and below, so neighbours never collide.
  // Vertical boards (phone) put them all on the right, where there is room.
  const sides = new Map<string, Side>();
  level.network.devices
    // Sides come from every device that can have a bubble, so hiding one does not move the others.
    .filter((d) => (info.get(d.id) ?? []).length > 0)
    .sort((a, b) => (transpose ? pos(a.id).y - pos(b.id).y : pos(a.id).x - pos(b.id).x))
    .forEach((d, i) => sides.set(d.id, transpose ? 'right' : i % 2 === 0 ? 'top' : 'bottom'));
  // Room is kept even for folded bubbles, so the board does not jump when one is shown again.
  const used = new Set(sides.values());

  const points = level.network.devices.map((d) => pos(d.id));
  const across = used.has('top') || used.has('bottom') ? BUBBLE_W / 2 - PAD + 10 : 0;
  const minX = Math.min(...points.map((p) => p.x)) - PAD - across;
  const minY = Math.min(...points.map((p) => p.y)) - PAD - (used.has('top') ? BUBBLE_H - 50 : 0);
  const maxX = Math.max(...points.map((p) => p.x)) + PAD + (used.has('right') ? BUBBLE_W - 20 : across);
  const maxY = Math.max(...points.map((p) => p.y)) + PAD + (used.has('bottom') ? BUBBLE_H - 50 : 0);

  const toggle = (id: string) =>
    setHidden((h) => {
      const next = new Set(h);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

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
      {/* Bubbles go last so they are drawn over links and neighbouring devices. */}
      {level.network.devices.map((d, i) => {
        const blocks = info.get(d.id) ?? [];
        if (blocks.length === 0) return null;
        const p = pos(d.id);
        const color = (nets.get(d.id) ?? []).map((k) => colors.get(k)).find(Boolean);
        return (
          <Bubble
            key={d.id}
            device={d}
            blocks={blocks}
            x={p.x}
            y={p.y}
            side={sides.get(d.id) ?? 'top'}
            index={i}
            color={color}
            folded={hidden.has(d.id)}
            onToggle={() => toggle(d.id)}
            onSlot={onSlot}
            selectedCard={selectedCard}
            faults={faults}
            links={level.network.links}
            peers={level.network.devices}
          />
        );
      })}
      {/* Packets and NAT tags on top: they are brief, and must not hide behind a bubble. */}
      <PacketLayer runs={runs} level={level} pos={pos} sides={sides} onMilestone={onMilestone} />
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
  folded: boolean;
  onToggle: () => void;
  onSlot: ((ref: SlotRef) => void) | undefined;
  selectedCard: Card | null;
  faults: SlotRef[];
  links: Level['network']['links'];
  peers: Device[];
}

/**
 * A gently floating speech bubble with the device's network settings. Open lines take cards (tap or drop);
 * the eye button folds the bubble into a small button and back.
 */
function Bubble({ device, blocks, x, y, side, index, color, folded, onToggle, onSlot, selectedCard, faults, links, peers }: BubbleProps) {
  const name = deviceName(device.id, device.kind);
  const w = boxWidth(name);
  const box =
    side === 'top'
      ? { x: x - BUBBLE_W / 2, y: y - 40 - BUBBLE_H, w: BUBBLE_W, h: BUBBLE_H }
      : side === 'bottom'
        ? { x: x - BUBBLE_W / 2, y: y + 40, w: BUBBLE_W, h: BUBBLE_H }
        : { x: x + w / 2 + 16, y: y - BUBBLE_H / 2, w: BUBBLE_W, h: BUBBLE_H };
  const titled = device.kind === 'router' || device.kind === 'internet';
  // Router interfaces are inside/outside; an internet interface is named by the device it faces.
  const ifaceTitle = (iface: string) => {
    if (device.kind === 'internet') {
      const link = links.find((l) => (l.a.device === device.id && l.a.iface === iface) || (l.b.device === device.id && l.b.iface === iface));
      const peerId = link ? (link.a.device === device.id ? link.b.device : link.a.device) : undefined;
      const peer = peers.find((d) => d.id === peerId);
      if (peer) return t('iface.toward', { name: deviceName(peer.id, peer.kind) });
    }
    const key = `iface.${iface}`;
    return t(key) === key ? iface : t(key);
  };
  const accent = color ? { ['--bubble-accent' as string]: color } : {};
  return (
    <foreignObject className="bubble-slot" data-bubble={device.id} x={box.x} y={box.y} width={box.w} height={box.h}>
      <div className={`bubble-wrap side-${side}`}>
        {folded ? (
          <button type="button" className="bubble-eye is-folded" style={accent} aria-label={t('ui.bubbleShow', { name })} onClick={onToggle}>
            <EyeIcon open={false} />
          </button>
        ) : (
          <div className="bubble" style={{ animationDelay: `${-index * 0.9}s`, ...accent }}>
            <button type="button" className="bubble-eye" aria-label={t('ui.bubbleHide', { name })} onClick={onToggle}>
              <EyeIcon open />
            </button>
            {blocks.map((b) => (
              <div key={b.iface} className="bubble-block">
                {titled && <div className="bubble-iface">{ifaceTitle(b.iface)}</div>}
                {b.lines.map((line) => (
                  <BubbleRow
                    key={line.slot.field}
                    device={name}
                    line={line}
                    onSlot={onSlot}
                    selectedCard={selectedCard}
                    fault={faults.some((f) => f.device === line.slot.device && f.iface === line.slot.iface && f.field === line.slot.field)}
                  />
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </foreignObject>
  );
}

function shownValue(line: BubbleLine): string {
  if (line.value === null) return t('bubble.unset');
  return line.slot.field === 'dhcp' ? 'ON' : line.value;
}

/** One line of a bubble. Open lines are buttons and drop targets for cards of their kind. */
interface RowProps {
  device: string;
  line: BubbleLine;
  onSlot: BubbleProps['onSlot'];
  selectedCard: Card | null;
  fault: boolean;
}

function BubbleRow({ device, line, onSlot, selectedCard, fault }: RowProps) {
  const { setNodeRef, isOver } = useDroppable({ id: bubbleKey(line.slot), disabled: line.locked });
  const label = <span className="bubble-label">{t(`bubble.${line.slot.field}`)}</span>;
  const value = <span className={line.value === null ? 'bubble-value is-unset' : 'bubble-value'}>{shownValue(line)}</span>;
  if (line.locked) {
    return (
      <div className={`bubble-line is-locked${fault ? ' is-fault' : ''}`} data-field={line.slot.field}>
        {label}
        {value}
      </div>
    );
  }
  return (
    <button
      ref={setNodeRef}
      type="button"
      className={`bubble-line is-open${isOver ? ' is-over' : ''}${fault ? ' is-fault' : ''}`}
      data-field={line.slot.field}
      data-accepts={selectedCard ? String(selectedCard.kind === line.slot.field) : undefined}
      aria-label={`${device} の ${t(`field.${line.slot.field}`)}：${shownValue(line)}`}
      onClick={() => onSlot?.(line.slot)}
    >
      {label}
      {value}
    </button>
  );
}

function EyeIcon({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
      <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="3" fill="currentColor" />
      {!open && <path d="M4 20 20 4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />}
    </svg>
  );
}

/** Milliseconds since `reset` last changed, ticking every frame. Reduced motion: jumps to the end. */
function useElapsed(reset: unknown): { ms: number; still: boolean } {
  // The clock remembers which `reset` it belongs to, so a new route starts from 0 without a reset call.
  const [clock, setClock] = useState<{ reset: unknown; ms: number }>({ reset, ms: 0 });
  const ms = clock.reset === reset ? clock.ms : 0;
  const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  useEffect(() => {
    const start = Date.now();
    if (still) return;
    const raf = typeof requestAnimationFrame !== 'undefined';
    let id: number;
    const tick = () => {
      setClock({ reset, ms: Date.now() - start });
      id = raf ? requestAnimationFrame(tick) : window.setTimeout(tick, 16);
    };
    id = raf ? requestAnimationFrame(tick) : window.setTimeout(tick, 16);
    return () => (raf ? cancelAnimationFrame(id) : window.clearTimeout(id));
  }, [reset, still]);
  return { ms, still };
}

interface PacketLayerProps {
  runs: PacketRun[];
  level: Level;
  pos: (id: string) => { x: number; y: number };
  sides: Map<string, Side>;
  onMilestone: Props['onMilestone'];
}

/**
 * The packets: each goal's packet follows its route again and again. A packet that cannot go on stops
 * with a mark on the device where it got stuck.
 */
function PacketLayer({ runs, level, pos, sides, onMilestone }: PacketLayerProps) {
  const { ms, still } = useElapsed(runs);
  const reported = useRef<{ runs: PacketRun[]; goals: Set<number> }>({ runs, goals: new Set() });

  useEffect(() => {
    if (reported.current.runs !== runs) reported.current = { runs, goals: new Set() };
    runs.forEach((run, i) => {
      if (reported.current.goals.has(i)) return;
      const reach = level.goals[i]?.expect !== 'block';
      const at = reach ? run.arrivedAt : run.steps.length - 1;
      if (at === null) return;
      if (still || ms >= at * LEG_MS) {
        reported.current.goals.add(i);
        onMilestone?.(runs, i);
      }
    });
  }, [ms, runs, still, level.goals, onMilestone]);

  return (
    <g className="packets" aria-hidden="true">
      {runs.map((run, i) => {
        if (run.steps.length === 0) return null;
        const p = still ? { from: run.steps.length - 1, to: run.steps.length - 1, f: 1, ended: true } : packetAt(run, ms);
        const a = pos(run.steps[p.from]!.device);
        const b = pos(run.steps[p.to]!.device);
        const x = a.x + (b.x - a.x) * p.f;
        const y = a.y + (b.y - a.y) * p.f;
        const stopped = run.failure !== undefined && p.ended;
        const direction = run.steps[p.to]!.direction;
        const resting = p.ended ? level.network.devices.find((d) => d.id === run.steps[p.to]!.device) : undefined;
        const w = resting ? boxWidth(deviceName(resting.id, resting.kind)) : 0;
        // A packet at rest (stuck, or back home) sits on the device's corner, so the device name stays readable.
        const px = resting ? x + w / 2 - 4 : x;
        const py = resting ? y - 26 : y;
        // After the packet passes a NAT router, a tag says which address was rewritten. It stays up for a
        // couple of legs so there is time to read it.
        const t0 = still ? -1 : ms % runDuration(run);
        const natStep = run.steps.findLast((s, k) => s.nat !== undefined && t0 >= k * LEG_MS && t0 < (k + NAT_LEGS) * LEG_MS);
        const nat = natStep?.nat;
        const natPos = natStep ? pos(natStep.device) : undefined;
        const natBelow = natStep ? sides.get(natStep.device) === 'top' : false;
        return (
          <g key={i}>
            {nat && natPos && (
              <foreignObject
                className="nat-tag-slot"
                x={natPos.x - 170}
                y={natBelow ? natPos.y + 34 : natPos.y - 34 - 56}
                width={340}
                height={56}
              >
                <div className={`nat-tag-wrap${natBelow ? ' is-below' : ''}`}>
                  <span className={`nat-tag dir-${natStep.direction}`}>{t(`nat.${nat.field}`, { before: nat.before, after: nat.after })}</span>
                </div>
              </foreignObject>
            )}
            {stopped && run.failure && (
              <g className="packet-stop" data-packet-stop={run.failure.at} transform={`translate(${x} ${y})`}>
                <rect className="packet-stop-ring" x={-w / 2 - 10} y={-36} width={w + 20} height={72} rx={22} />
              </g>
            )}
            <g
              className={`packet dir-${direction}${stopped ? ' is-stopped' : ''}`}
              transform={`translate(${px} ${py})`}
            >
              <g className="packet-body">
                <rect x={-15} y={-11} width={30} height={22} rx={5} />
                <path d="M-15 -9 0 3 15 -9" />
                {stopped && (
                  <g className="packet-x" transform="translate(14 -12)">
                    <circle r={9} />
                    <path d="M-4 -4 4 4 M4 -4 -4 4" />
                  </g>
                )}
              </g>
            </g>
          </g>
        );
      })}
    </g>
  );
}
