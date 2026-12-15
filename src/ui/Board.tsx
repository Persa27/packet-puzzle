import { useEffect, useRef, useState } from 'react';
import type { Entries } from '../game/state';
import type { Scene } from '../game/scene';
import { deviceNetworks, networkColors } from '../game/subnets';
import { bubbleInfo, type BubbleBlock, type BubbleLine } from '../game/slots';
import { LEG_MS, packetAt, runDuration, type PacketRun } from '../game/packet';
import { deviceName, fieldLabel, t } from '../i18n';
import type { Device, SlotRef } from '../sim/types';
import type { GatewayLink } from '../game/gateway';
import { bubbleRect, boxWidth, gatewayShape, planBoard, type Bow, type Side } from './boardLayout';
import { OctetInput } from './OctetInput';
import { focusPoint, MAX_VIEW, useViewport, viewLimit } from './useViewport';

interface Props {
  scene: Scene;
  entries: Entries;
  /** the device whose settings are open */
  selected?: string | null;
  onSelectDevice: (id: string) => void;
  /** a box in a bubble was typed in */
  onOctet?: (ref: SlotRef, index: number, text: string) => void;
  /** a dotted address was pasted into a box in a bubble */
  onPaste?: (ref: SlotRef, index: number, text: string) => void;
  /** packet routes to animate, one per goal */
  runs?: PacketRun[];
  /** called once per goal when its packet first arrives (reach goal) or stops (block goal) */
  onMilestone?: (runs: PacketRun[], goal: number) => void;
  /** slots to blink: the likely cause of a stopped packet */
  faults?: SlotRef[];
  /** devices drawn switched off */
  offline?: ReadonlySet<string>;
  /** devices a packet has reached at least once */
  opened?: ReadonlySet<string>;
  /** links packets are flowing over now, keyed by linkKey */
  liveLinks?: ReadonlySet<string>;
  /** revealed areas: their names (i18n keys) and devices */
  areas?: { name: string; devices: string[] }[];
  /** short faded stubs toward hidden devices */
  fogLinks?: { from: string; dx: number; dy: number }[];
  gateways?: GatewayLink[];
  /** when `key` changes, the view eases to centre on (x, y) */
  /** the area to bring into view when its key changes: the box around its devices */
  /** devices the player should set now, drawn so they stand out */
  targets?: ReadonlySet<string>;
  focus?: { minX: number; minY: number; maxX: number; maxY: number; target?: { x: number; y: number }; key: string };
}

/** The key of a link between two devices, the same whichever end comes first. */
export const linkKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

/** The slot a bubble is drawn in: wide enough for any bubble; taller ones overflow it evenly. */
const BUBBLE_W = 240;
const BUBBLE_H = 180;
/** How many legs the NAT tag stays up after the packet passes the router. */
const NAT_LEGS = 2.2;
/** Room kept around an area brought into view: a device and the bubble beside it. */
const FOCUS_MARGIN = 200;

/** How the board is drawn at its current size on screen (see viewLimit). Tracks resizes where supported. */
function usePortrait() {
  const ref = useRef<SVGSVGElement>(null);
  const [limit, setLimit] = useState<ReturnType<typeof viewLimit>>({ portrait: false, max: MAX_VIEW });
  useEffect(() => {
    const el = ref.current?.parentElement;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      const next = viewLimit(el.clientWidth, el.clientHeight);
      setLimit((l) => (l.portrait === next.portrait && Math.abs(l.max.h - next.max.h) < 1 ? l : next));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, limit] as const;
}

export function Board({
  scene,
  entries,
  selected = null,
  onSelectDevice,
  onOctet,
  onPaste,
  runs = [],
  onMilestone,
  faults = [],
  offline,
  opened,
  liveLinks,
  areas = [],
  fogLinks = [],
  gateways = [],
  targets,
  focus,
}: Props) {
  const [svgRef, { portrait, max: viewMax }] = usePortrait();
  const raw = (id: string) => scene.layout[id] ?? { x: 0, y: 0 };
  const xs = scene.network.devices.map((d) => raw(d.id).x);
  const ys = scene.network.devices.map((d) => raw(d.id).y);
  // A sideways level on a portrait screen is drawn top to bottom, so devices stay big enough to tap.
  const transpose = portrait && Math.max(...xs) - Math.min(...xs) > Math.max(...ys) - Math.min(...ys);
  const pos = (id: string) => {
    const p = raw(id);
    return transpose ? { x: p.y, y: p.x } : p;
  };
  // Bubbles are shown by default; each has an eye button that folds it away and back.
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set());
  const info = new Map(scene.network.devices.map((d) => [d.id, bubbleInfo(scene, entries, d.id)]));
  // Bubbles, arrow labels and area names are placed so none covers another. Room is kept even for folded
  // bubbles, so the board does not jump when one is shown again.
  const plan = planBoard({ scene, entries, transpose, offline, gateways, areas, fog: fogLinks });
  const sides = plan.sides;
  const { x: minX, y: minY, w: boardW, h: boardH } = plan.bounds;

  const toggle = (id: string) =>
    setHidden((h) => {
      const next = new Set(h);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const nets = deviceNetworks(scene, entries);
  const colors = networkColors([...nets.values()].flat());
  const viewport = useViewport({ x: minX, y: minY, w: boardW, h: boardH }, viewMax);
  const focusKey = focus?.key;
  const focusRef = useRef(viewport.focus);
  useEffect(() => {
    focusRef.current = viewport.focus;
  });
  useEffect(() => {
    if (focus && focusKey !== undefined) {
      const box = transpose ? { minX: focus.minY, minY: focus.minX, maxX: focus.maxY, maxY: focus.maxX } : focus;
      const target = focus.target && (transpose ? { x: focus.target.y, y: focus.target.x } : focus.target);
      const p = focusPoint(box, viewMax, FOCUS_MARGIN, target);
      focusRef.current(p.x, p.y);
    }
    // Only a new key, or the board turning on its side, moves the view; the box itself may be recomputed on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey, transpose]);
  const shift = (dx: number, dy: number) => (transpose ? { dx: dy, dy: dx } : { dx, dy });

  return (
    <svg ref={svgRef} className="board" viewBox={viewport.viewBox} role="group" aria-label={t('ui.board')} {...viewport.handlers}>
      <defs>
        <marker id="gw-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" className="gw-head" />
        </marker>
      </defs>
      {plan.areaLabels.map((a) => (
        <text key={a.name} className="area-label" x={a.x} y={a.y} textAnchor="middle">
          {a.name}
        </text>
      ))}
      {scene.network.links.map((l) => {
        const a = pos(l.a.device);
        const b = pos(l.b.device);
        const key = linkKey(l.a.device, l.b.device);
        const live = liveLinks?.has(key) ?? false;
        return <line key={key} data-link={key} className={`board-link${live ? ' is-live' : ''}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
      })}
      {fogLinks.map((f, i) => {
        const a = pos(f.from);
        const { dx, dy } = shift(f.dx, f.dy);
        return (
          <g key={`${f.from}-${i}`} data-fog={f.from} className="fog-link">
            <line x1={a.x} y1={a.y} x2={a.x + dx} y2={a.y + dy} />
            <text x={a.x + dx * 1.18} y={a.y + dy * 1.18 + 7} textAnchor="middle">
              ？
            </text>
          </g>
        );
      })}
      {gateways.map((g) => (
        <GatewayArrow key={g.from} link={g} pos={pos} bow={plan.bows.get(g.from) ?? 1} along={plan.alongs.get(g.from) ?? 0.5} />
      ))}
      {scene.network.devices.map((d) => (
        <DeviceNode
          key={d.id}
          device={d}
          pos={pos(d.id)}
          colors={(nets.get(d.id) ?? []).map((k) => colors.get(k) ?? '')}
          selected={selected === d.id}
          offline={offline?.has(d.id) ?? false}
          opened={opened?.has(d.id) ?? false}
          target={targets?.has(d.id) ?? false}
          onSelect={onSelectDevice}
        />
      ))}
      {/* Bubbles go last so they are drawn over links and neighbouring devices. */}
      {scene.network.devices.map((d, i) => {
        const blocks = info.get(d.id) ?? [];
        if (blocks.length === 0) return null;
        const p = pos(d.id);
        const color = (nets.get(d.id) ?? []).map((k) => colors.get(k)).find(Boolean);
        return (
          <Bubble
            key={d.id}
            device={d}
            onPick={onSelectDevice}
            blocks={blocks}
            x={p.x}
            y={p.y}
            side={sides.get(d.id) ?? 'top'}
            index={i}
            color={color}
            folded={hidden.has(d.id)}
            onToggle={() => toggle(d.id)}
            onOctet={onOctet}
            onPaste={onPaste}
            faults={faults}
            links={scene.network.links}
            peers={scene.network.devices}
          />
        );
      })}
      {/* Packets and NAT tags on top: they are brief, and must not hide behind a bubble. */}
      <PacketLayer runs={runs} network={scene.network} pos={pos} sides={sides} onMilestone={onMilestone} />
    </svg>
  );
}

interface NodeProps {
  device: Device;
  pos: { x: number; y: number };
  colors: string[];
  selected: boolean;
  offline: boolean;
  opened: boolean;
  target: boolean;
  onSelect: (id: string) => void;
}

function DeviceNode({ device: d, pos: p, colors, selected, offline, opened, target, onSelect }: NodeProps) {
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
      className={`board-device kind-${d.kind}${selected ? ' is-selected' : ''}${offline ? ' is-offline' : ''}${opened ? ' is-opened' : ''}${target ? ' is-target' : ''}`}
      transform={`translate(${p.x} ${p.y})`}
      onClick={() => onSelect(d.id)}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
          e.preventDefault();
          onSelect(d.id);
        }
      }}
    >
      {target && (
        <rect
          className="target-ring"
          x={-w / 2 - 13 - colors.length * 8}
          y={-39 - colors.length * 8}
          width={w + 26 + colors.length * 16}
          height={78 + colors.length * 16}
          rx={26 + colors.length * 8}
          aria-hidden="true"
        />
      )}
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
      {offline && (
        <text className="device-offline" y={46} textAnchor="middle">
          {t('ui.offline')}
        </text>
      )}
      {target && (
        <g className="device-target" transform={`translate(${-w / 2} -26)`} aria-hidden="true">
          <rect x={-22} y={-11} width={44} height={22} rx={11} />
          <text y={4} textAnchor="middle">
            {t('ui.targetBadge')}
          </text>
        </g>
      )}
      {opened && !offline && (
        <g className="device-opened" transform={`translate(${w / 2} -26)`} aria-hidden="true">
          <circle r={10} />
          <path d="M-4.5 0 L-1 3.5 L5 -3.5" />
        </g>
      )}
    </g>
  );
}

interface GatewayArrowProps {
  link: GatewayLink;
  pos: (id: string) => { x: number; y: number };
  bow: Bow;
  along: number;
}

/** Where a device's gateway points: a curved arrow to the device that has that address, or a question mark. */
function GatewayArrow({ link, pos, bow, along }: GatewayArrowProps) {
  const { path, mid, end, label } = gatewayShape(link, pos, bow, along);
  return (
    <g data-gateway-from={link.from} data-gateway-state={link.state} className={`gw-arrow gw-${link.state}`}>
      <path d={path} markerEnd="url(#gw-head)" />
      <text className="gw-label" x={label.x} y={label.y} textAnchor="middle">
        {t(`gw.${link.state}`)}
      </text>
      {link.state === 'outside' && (
        <text className="gw-cross" x={mid.x} y={mid.y + 7} textAnchor="middle">
          ✕
        </text>
      )}
      {end && (
        <text className="gw-unknown" x={end.x + 14} y={end.y + 7} textAnchor="middle">
          ？
        </text>
      )}
    </g>
  );
}



interface BubbleProps {
  device: Device;
  /** typing into the bubble picks its device, so the settings panel shows it in full size */
  onPick: (id: string) => void;
  blocks: BubbleBlock[];
  x: number;
  y: number;
  side: Side;
  index: number;
  color: string | undefined;
  folded: boolean;
  onToggle: () => void;
  onOctet: Props['onOctet'];
  onPaste: Props['onPaste'];
  faults: SlotRef[];
  links: Scene['network']['links'];
  peers: Device[];
}

/**
 * A gently floating speech bubble with the device's network settings. Typed fields show their octet boxes;
 * the eye button folds the bubble into a small button and back.
 */
function Bubble({ device, onPick, blocks, x, y, side, index, color, folded, onToggle, onOctet, onPaste, faults, links, peers }: BubbleProps) {
  const name = deviceName(device.id, device.kind);
  const w = boxWidth(name);
  // The slot is a fixed size; the bubble sits against the side nearest the device, its tail pointing back.
  const inner = bubbleRect({ x, y, w }, { w: BUBBLE_W, h: BUBBLE_H }, side);
  const box =
    side === 'top'
      ? { ...inner, y: inner.y + 12 }
      : side === 'bottom'
        ? { ...inner, y: inner.y - 12 }
        : side === 'right'
          ? { ...inner, x: inner.x - 12 }
          : { ...inner, x: inner.x + 12 };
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
    <foreignObject className="bubble-slot" data-bubble={device.id} onFocus={() => onPick(device.id)} x={box.x} y={box.y} width={box.w} height={box.h}>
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
                    router={titled}
                    line={line}
                    onOctet={onOctet}
                    onPaste={onPaste}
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

/** One line of a bubble: a label and either the value or the octet boxes to type it. */
interface RowProps {
  device: string;
  /** a router's (or the internet's) bubble, whose way out is a default route */
  router: boolean;
  line: BubbleLine;
  onOctet: Props['onOctet'];
  onPaste: Props['onPaste'];
  fault: boolean;
}

function BubbleRow({ device, router, line, onOctet, onPaste, fault }: RowProps) {
  const label = <span className="bubble-label">{fieldLabel(line.slot.field, router, 'bubble')}</span>;
  const { input } = line;
  const field = line.slot.field;
  // Only real settings carry octet boxes; a host name line never does.
  const slot: SlotRef | null = field === 'name' ? null : { ...line.slot, field };
  return (
    <div className={`bubble-line${input ? ' is-input' : ''}${fault ? ' is-fault' : ''}`} data-field={line.slot.field}>
      {label}
      {input && slot ? (
        <OctetInput
          label={`${device} の ${fieldLabel(line.slot.field, router)}`}
          texts={input.texts}
          editable={input.editable}
          onChange={(i, text) => onOctet?.(slot, i, text)}
          onPaste={(i, text) => onPaste?.(slot, i, text)}
        />
      ) : (
        <span className={line.value === null ? 'bubble-value is-unset' : 'bubble-value'}>{shownValue(line)}</span>
      )}
    </div>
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
  network: Scene['network'];
  pos: (id: string) => { x: number; y: number };
  sides: Map<string, Side>;
  onMilestone: Props['onMilestone'];
}

/**
 * The packets: each goal's packet follows its route again and again. A packet that cannot go on stops
 * with a mark on the device where it got stuck.
 */
function PacketLayer({ runs, network, pos, sides, onMilestone }: PacketLayerProps) {
  const { ms, still } = useElapsed(runs);
  const reported = useRef<{ runs: PacketRun[]; goals: Set<number> }>({ runs, goals: new Set() });

  useEffect(() => {
    if (reported.current.runs !== runs) reported.current = { runs, goals: new Set() };
    runs.forEach((run, i) => {
      if (reported.current.goals.has(i)) return;
      // A packet that arrives reports on arrival; one that cannot arrive reports when it stops.
      const at = run.arrivedAt ?? run.steps.length - 1;
      if (still || ms >= at * LEG_MS) {
        reported.current.goals.add(i);
        onMilestone?.(runs, i);
      }
    });
  }, [ms, runs, still, onMilestone]);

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
        const resting = p.ended ? network.devices.find((d) => d.id === run.steps[p.to]!.device) : undefined;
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
