import type { GatewayLink } from '../game/gateway';
import type { Scene } from '../game/scene';
import { bubbleInfo, type BubbleBlock } from '../game/slots';
import type { Entries } from '../game/state';
import { deviceName, fieldLabel, t } from '../i18n';

/**
 * Where the board's text goes. Devices stay where the map puts them; speech bubbles, gateway labels and
 * area names each take the first free spot from a short list of candidates, so no two pieces of text
 * cover each other. Sizes are estimates, measured once against the real bubbles in a browser.
 */

export type Side = 'top' | 'bottom' | 'right' | 'left';
export type Bow = 1 | -1;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LayoutInput {
  /** device centres, already turned for a portrait board, with their box widths */
  devices: { id: string; x: number; y: number; w: number; offline: boolean }[];
  /** bubbles in the order they are placed, with their estimated sizes */
  bubbles: { id: string; w: number; h: number }[];
  /** a board drawn top to bottom: bubbles prefer the sides */
  portrait: boolean;
  gateways: GatewayLink[];
  areas: { name: string; devices: string[] }[];
  /** the question marks at the ends of fogged links */
  fog: { x: number; y: number }[];
}

export interface Placed {
  kind: 'device' | 'bubble' | 'gateway' | 'area' | 'fog';
  id: string;
  rect: Rect;
}

export interface BoardLayout {
  sides: Map<string, Side>;
  /** which way each gateway arrow bends (1 down, -1 up), and where along it its label sits */
  bows: Map<string, Bow>;
  alongs: Map<string, number>;
  areaLabels: { name: string; x: number; y: number }[];
  rects: Placed[];
  bounds: Rect;
}

/** Room between a device and its bubble: the slot's gap plus the tail. */
const BUBBLE_GAP = 52;
const SIDE_GAP = 28;
/** Bubbles float a few pixels; text boxes are kept this far apart. */
const MARGIN = 6;
const AREA_FONT = 22;
const GW_FONT = 13;
const PAD = 40;

export function overlaps(a: Rect, b: Rect, margin = 0): boolean {
  return a.x < b.x + b.w + margin && b.x < a.x + a.w + margin && a.y < b.y + b.h + margin && b.y < a.y + a.h + margin;
}

function overlapArea(a: Rect, b: Rect): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + MARGIN;
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + MARGIN;
  return w > 0 && h > 0 ? w * h : 0;
}

/** Rough width of a line of text: full-width characters are about as wide as the font is tall. */
export function textWidth(text: string, px: number): number {
  let w = 0;
  for (const ch of text) w += ch.charCodeAt(0) > 0xff ? px : px * 0.6;
  return w;
}

/** The device box's width for its name. */
export function boxWidth(name: string): number {
  return Math.max(68, Math.round(textWidth(name, 15) + 26));
}

const BUBBLE_MAX_W = 240;
const LINE_H = 24;
const TITLE_H = 18;
const RULE_H = 9;

/** The size a bubble will take up, from what it lists. */
export function bubbleSize(blocks: BubbleBlock[], titled: boolean): { w: number; h: number } {
  let h = 16;
  let w = 0;
  blocks.forEach((b, i) => {
    if (i > 0) h += RULE_H;
    if (titled) h += TITLE_H;
    h += b.lines.length * LINE_H;
    for (const line of b.lines) {
      const label = textWidth(fieldLabel(line.slot.field, titled, 'bubble'), 14);
      const value = line.input ? 180 : textWidth(line.value ?? t('bubble.unset'), 14);
      w = Math.max(w, label + value + 56);
    }
  });
  return { w: Math.min(BUBBLE_MAX_W, Math.round(w)), h };
}

/** Where a bubble of this size sits on this side of a device. */
export function bubbleRect(d: { x: number; y: number; w: number }, size: { w: number; h: number }, side: Side): Rect {
  if (side === 'top') return { x: d.x - size.w / 2, y: d.y - BUBBLE_GAP - size.h, ...size };
  if (side === 'bottom') return { x: d.x - size.w / 2, y: d.y + BUBBLE_GAP, ...size };
  if (side === 'right') return { x: d.x + d.w / 2 + SIDE_GAP, y: d.y - size.h / 2, ...size };
  return { x: d.x - d.w / 2 - SIDE_GAP - size.w, y: d.y - size.h / 2, ...size };
}

export interface GatewayShape {
  path: string;
  label: { x: number; y: number };
  /** where the question mark goes when nobody has the address */
  end: { x: number; y: number } | null;
  /** where the cross goes when the gateway is outside the network */
  mid: { x: number; y: number };
}

/** The curved arrow from a device to its gateway, bent the given way, its label `along` the way (0 to 1). */
export function gatewayShape(link: GatewayLink, pos: (id: string) => { x: number; y: number }, bow: Bow, along = 0.5): GatewayShape {
  const a = pos(link.from);
  let path: string;
  let mid: { x: number; y: number };
  let end: { x: number; y: number } | null = null;
  if (link.state === 'self') {
    const y = a.y + bow * 30;
    path = `M ${a.x - 20} ${y} C ${a.x - 60} ${y + bow * 70}, ${a.x + 60} ${y + bow * 70}, ${a.x + 20} ${y}`;
    mid = { x: a.x, y: y + bow * 62 };
  } else if (link.to === null || link.state === 'nobody') {
    const y = a.y + bow * 34;
    end = { x: a.x + 70, y: y + bow * 30 };
    path = `M ${a.x + 10} ${y} Q ${a.x + 40} ${y + bow * 40}, ${end.x} ${end.y}`;
    mid = { x: a.x + 40, y: y + bow * 40 };
  } else {
    const b = pos(link.to);
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    // A normal to the straight line, turned the way the arrow bends.
    let nx = -(b.y - a.y) / len;
    let ny = (b.x - a.x) / len;
    if (ny * bow < 0 || (ny === 0 && nx * bow < 0)) [nx, ny] = [-nx, -ny];
    const off = 26;
    const c = { x: (a.x + b.x) / 2 + nx * 60, y: (a.y + b.y) / 2 + ny * 60 };
    path = `M ${a.x + nx * off} ${a.y + ny * off} Q ${c.x} ${c.y}, ${b.x + nx * off} ${b.y + ny * off}`;
    mid = { x: (a.x + b.x) / 4 + c.x / 2, y: (a.y + b.y) / 4 + c.y / 2 };
    // A point on the curve, and the label a little further out from it.
    const u = 1 - along;
    const on = { x: u * u * a.x + 2 * u * along * c.x + along * along * b.x, y: u * u * a.y + 2 * u * along * c.y + along * along * b.y };
    return { path, mid, end, label: { x: on.x + nx * 22, y: on.y + ny * 22 + 5 } };
  }
  return { path, mid, end, label: { x: mid.x, y: mid.y + bow * 20 } };
}

/** The box around a line of SVG text drawn with its baseline at y. */
function textRect(x: number, y: number, text: string, px: number): Rect {
  const w = textWidth(text, px) + 4;
  return { x: x - w / 2, y: y - px * 0.9, w, h: px * 1.2 };
}

export function layoutBoard(input: LayoutInput): BoardLayout {
  const at = new Map(input.devices.map((d) => [d.id, d]));
  const pos = (id: string) => at.get(id) ?? { x: 0, y: 0 };
  const rects: Placed[] = [];
  for (const d of input.devices) {
    // The box, its network rings and the tick in its corner; the "off" label below when switched off.
    rects.push({ kind: 'device', id: d.id, rect: { x: d.x - d.w / 2 - 12, y: d.y - 38, w: d.w + 24, h: d.offline ? 96 : 76 } });
  }
  input.fog.forEach((f, i) => rects.push({ kind: 'fog', id: `fog${i}`, rect: { x: f.x - 13, y: f.y - 20, w: 26, h: 26 } }));

  /** The candidate that covers the least, the first free one winning outright. */
  const pick = <T>(candidates: T[], rectsOf: (c: T) => Rect[], id: string): T => {
    let best = candidates[0] as T;
    let bestCost = Infinity;
    for (const c of candidates) {
      let cost = 0;
      for (const r of rectsOf(c)) for (const p of rects) if (p.id !== id) cost += overlapArea(r, p.rect);
      if (cost === 0) return c;
      if (cost < bestCost) [best, bestCost] = [c, cost];
    }
    return best;
  };

  // Gateway labels first: an arrow is fixed at both ends, while a bubble can go round it.
  const bows = new Map<string, Bow>();
  const alongs = new Map<string, number>();
  for (const g of input.gateways) {
    const preferred: Bow = input.portrait ? -1 : 1;
    const text = t(`gw.${g.state}`);
    const shapeRects = ({ bow, along }: { bow: Bow; along: number }) => {
      const s = gatewayShape(g, pos, bow, along);
      return [textRect(s.label.x, s.label.y, text, GW_FONT), ...(s.end ? [{ x: s.end.x, y: s.end.y - 14, w: 28, h: 26 }] : [])];
    };
    const candidates = [preferred, -preferred as Bow].flatMap((bow) => [0.5, 0.35, 0.65, 0.2, 0.8].map((along) => ({ bow, along })));
    const choice = pick(candidates, shapeRects, `gw:${g.from}`);
    bows.set(g.from, choice.bow);
    alongs.set(g.from, choice.along);
    for (const r of shapeRects(choice)) rects.push({ kind: 'gateway', id: `gw:${g.from}`, rect: r });
  }

  // Bubbles: landscape boards alternate above and below; portrait boards prefer the right, and the left
  // last, as a phone's view starts at the area's centre and the left edge is the first to be cut off.
  const sides = new Map<string, Side>();
  input.bubbles.forEach((b, i) => {
    const d = at.get(b.id);
    if (!d) return;
    const order: Side[] = input.portrait
      ? ['right', 'bottom', 'top', 'left']
      : i % 2 === 0
        ? ['top', 'bottom', 'right', 'left']
        : ['bottom', 'top', 'right', 'left'];
    const side = pick(order, (s) => [bubbleRect(d, b, s)], b.id);
    sides.set(b.id, side);
    rects.push({ kind: 'bubble', id: b.id, rect: bubbleRect(d, b, side) });
  });

  // Area names: above, below or beside the area's devices, wherever is free.
  const areaLabels: BoardLayout['areaLabels'] = [];
  for (const a of input.areas) {
    const ps = a.devices.filter((id) => at.has(id)).map(pos);
    if (ps.length === 0) continue;
    const name = t(a.name);
    const w = textWidth(name, AREA_FONT) + 4;
    const left = Math.min(...ps.map((p) => p.x));
    const right = Math.max(...ps.map((p) => p.x));
    const top = Math.min(...ps.map((p) => p.y));
    const bottom = Math.max(...ps.map((p) => p.y));
    const cx = (left + right) / 2;
    const cy = (top + bottom) / 2;
    const candidates: { x: number; y: number }[] = [];
    for (const dy of [60, 100, 140, 200, 260]) candidates.push({ x: cx, y: top - dy }, { x: cx, y: bottom + dy + 20 });
    for (const dx of [70, 120, 180]) candidates.push({ x: left - dx - w / 2, y: cy + 8 }, { x: right + dx + w / 2, y: cy + 8 });
    for (const dy of [60, 100, 140]) {
      for (const x of [left, right]) candidates.push({ x, y: top - dy }, { x, y: bottom + dy + 20 });
    }
    const spot = pick(candidates, (c) => [textRect(c.x, c.y, name, AREA_FONT)], `area:${a.name}`);
    areaLabels.push({ name, ...spot });
    rects.push({ kind: 'area', id: `area:${a.name}`, rect: textRect(spot.x, spot.y, name, AREA_FONT) });
  }

  const x0 = Math.min(...rects.map((r) => r.rect.x)) - PAD;
  const y0 = Math.min(...rects.map((r) => r.rect.y)) - PAD;
  const x1 = Math.max(...rects.map((r) => r.rect.x + r.rect.w)) + PAD;
  const y1 = Math.max(...rects.map((r) => r.rect.y + r.rect.h)) + PAD;
  return { sides, bows, alongs, areaLabels, rects, bounds: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } };
}

export interface PlanInput {
  scene: Scene;
  entries: Entries;
  /** draw the map top to bottom (a wide map on a phone) */
  transpose: boolean;
  offline?: ReadonlySet<string>;
  gateways: GatewayLink[];
  /** area names (i18n keys) and their devices */
  areas: { name: string; devices: string[] }[];
  /** fogged link ends, in map coordinates before turning */
  fog: { from: string; dx: number; dy: number }[];
}

/** The board's layout for a scene: devices turned for a portrait board, then everything placed around them. */
export function planBoard({ scene, entries, transpose, offline, gateways, areas, fog }: PlanInput): BoardLayout {
  const pos = (id: string) => {
    const p = scene.layout[id] ?? { x: 0, y: 0 };
    return transpose ? { x: p.y, y: p.x } : p;
  };
  const devices = scene.network.devices.map((d) => ({ id: d.id, ...pos(d.id), w: boxWidth(deviceName(d.id, d.kind)), offline: offline?.has(d.id) ?? false }));
  const bubbles = scene.network.devices
    .map((d) => ({ d, blocks: bubbleInfo(scene, entries, d.id) }))
    .filter((b) => b.blocks.length > 0)
    .sort((a, b) => (transpose ? pos(a.d.id).y - pos(b.d.id).y : pos(a.d.id).x - pos(b.d.id).x))
    .map((b) => ({ id: b.d.id, ...bubbleSize(b.blocks, b.d.kind === 'router' || b.d.kind === 'internet') }));
  const fogMarks = fog.map((f) => {
    const a = pos(f.from);
    const [dx, dy] = transpose ? [f.dy, f.dx] : [f.dx, f.dy];
    return { x: a.x + dx * 1.18, y: a.y + dy * 1.18 + 7 };
  });
  return layoutBoard({ devices, bubbles, portrait: transpose, gateways, areas, fog: fogMarks });
}
