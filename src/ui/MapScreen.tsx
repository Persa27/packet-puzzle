import { useEffect, useMemo, useState } from 'react';
import { gatewayLinks } from '../game/gateway';
import { packetRun } from '../game/packet';
import { deviceSlots } from '../game/slots';
import { deviceName, t } from '../i18n';
import type { SlotRef } from '../sim/types';
import { workingExamples } from '../world/notes';
import { reachability } from '../world/reach';
import { initialProgress, pasteInto, settle, typeOctet, type GameEvent } from '../world/progress';
import { clearProgress, loadProgress, saveProgress } from '../world/save';
import { areaOf, simNetwork, visibleDevices, visibleScene } from '../world/scene';
import type { Progress, World } from '../world/schema';
import type { WeaponId } from '../world/weapons';
import { Board, linkKey } from './Board';
import { Dialog } from './Dialog';
import { Hints } from './Hints';
import { Notebook } from './Notebook';
import { RouteInfo } from './RouteInfo';
import { SettingsPanel } from './SettingsPanel';

interface Props {
  world: World;
}

interface State {
  progress: Progress;
  /** the latest events, newest last */
  events: GameEvent[];
  /** a weapon whose introduction is showing */
  intro: WeaponId | null;
  /** the area the view last moved to */
  focus: string | null;
}

const MAX_TOASTS = 3;
const TOAST_MS = 4000;
const FOG_LEN = 70;

function start(world: World, p: Progress): State {
  return { progress: settle(world, p).progress, events: [], intro: null, focus: areaOf(world, world.origin) ?? null };
}

/** The newest area revealed among the events, else the current focus. */
function nextFocus(events: GameEvent[], current: string | null): string | null {
  const last = [...events].reverse().find((e) => e.kind === 'revealed');
  return last?.kind === 'revealed' ? last.area : current;
}

/** The first weapon among the events that has not been introduced yet. */
function freshWeapon(events: GameEvent[], p: Progress): WeaponId | null {
  const e = events.find((x) => x.kind === 'weapon' && !p.introsSeen.includes(x.weapon));
  return e?.kind === 'weapon' ? e.weapon : null;
}

/** The one growing map: typing opens routes, connected areas hand over weapons that reach further. */
export function MapScreen({ world }: Props) {
  const [state, setState] = useState<State>(() => start(world, loadProgress(world)));
  const { progress } = state;
  const [selected, setSelected] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [hintSteps, setHintSteps] = useState<Record<string, number>>({});
  const [notebookOpen, setNotebookOpen] = useState(false);
  const phone = usePhone();

  useEffect(() => saveProgress(progress), [progress]);
  // Toasts fade after a while; a new one restarts the clock.
  useEffect(() => {
    if (state.events.length === 0) return;
    const id = setTimeout(() => setState((s) => ({ ...s, events: [] })), TOAST_MS);
    return () => clearTimeout(id);
  }, [state.events]);

  // Recomputed only when something that changes routes changes.
  const { entries, weapons, revealed, powered, origins } = progress;
  const routeKey = { entries, weapons, revealed, powered, origins };
  const reach = useMemo(
    () => reachability(world, { ...progress, ...routeKey }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [world, entries, weapons, revealed, powered, origins],
  );
  const net = useMemo(
    () => simNetwork(world, { ...progress, ...routeKey }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [world, entries, weapons, powered],
  );
  const scene = useMemo(
    () => visibleScene(world, { ...progress, ...routeKey }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [world, weapons, revealed],
  );

  const update = (f: (p: Progress) => Progress) =>
    setState((s) => {
      const next = f(s.progress);
      if (next === s.progress) return s;
      const r = settle(world, next);
      return {
        ...s,
        progress: r.progress,
        events: [...s.events, ...r.events].slice(-MAX_TOASTS),
        intro: s.intro ?? freshWeapon(r.events, r.progress),
        focus: nextFocus(r.events, s.focus),
      };
    });
  const onOctet = (ref: SlotRef, index: number, text: string) => update((p) => typeOctet(world, p, ref, index, text));
  const onPaste = (ref: SlotRef, index: number, text: string) => update((p) => pasteInto(world, p, ref, index, text));
  const closeIntro = () =>
    setState((s) => (s.intro ? { ...s, intro: null, progress: { ...s.progress, introsSeen: [...s.progress.introsSeen, s.intro] } } : s));
  const closeEnding = () => setState((s) => ({ ...s, progress: { ...s.progress, endingSeen: true } }));
  const restart = () => {
    if (!window.confirm(t('ui.restartConfirm'))) return;
    clearProgress();
    setSelected(null);
    setHintSteps({});
    setState(start(world, initialProgress(world)));
  };

  // What the board shows.
  const name = (id: string) => {
    const d = world.network.devices.find((x) => x.id === id);
    return deviceName(id, d?.kind ?? 'pc');
  };
  const offline = new Set(world.offline.filter((id) => !powered.includes(id)));
  const opened = new Set(progress.opened);
  const liveLinks = useMemo(() => {
    const keys = new Set<string>();
    for (const r of reach.values()) {
      if (!r.ok) continue;
      const steps = packetRun(net, r.result).steps.filter((s) => s.direction === 'request');
      for (let i = 1; i < steps.length; i++) keys.add(linkKey(steps[i - 1]!.device, steps[i]!.device));
    }
    return keys;
  }, [reach, net]);
  const selectedReach = selected ? reach.get(selected) : undefined;
  const runs = useMemo(() => (selectedReach ? [packetRun(net, selectedReach.result)] : []), [selectedReach, net]);
  const faults = selectedReach && !selectedReach.ok && selectedReach.result.failure?.slot ? [selectedReach.result.failure.slot] : [];
  const gateways = gatewayLinks(scene, entries);

  const centre = (devices: string[]) => {
    const ps = devices.map((id) => world.layout[id] ?? { x: 0, y: 0 });
    const xs = ps.map((p) => p.x);
    const ys = ps.map((p) => p.y);
    return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2, top: Math.min(...ys) };
  };
  const shownAreas = world.areas.filter((a) => revealed.includes(a.id));
  const areas = shownAreas.map((a) => ({ name: a.name, devices: a.devices }));
  const visible = visibleDevices(world, progress);
  const fogLinks = world.network.links.flatMap((l) => {
    const [from, to] = visible.has(l.a.device) && !visible.has(l.b.device) ? [l.a.device, l.b.device] : visible.has(l.b.device) && !visible.has(l.a.device) ? [l.b.device, l.a.device] : [];
    if (!from || !to) return [];
    const a = world.layout[from] ?? { x: 0, y: 0 };
    const b = world.layout[to] ?? { x: 0, y: 0 };
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return [{ from, dx: ((b.x - a.x) / len) * FOG_LEN, dy: ((b.y - a.y) / len) * FOG_LEN }];
  });
  const focusArea = world.areas.find((a) => a.id === state.focus);
  const focus = focusArea ? { ...centre(focusArea.devices), key: focusArea.id } : undefined;

  // Hints follow the selected device's area, else the first open puzzle.
  const hintArea =
    world.areas.find((a) => selected !== null && a.devices.includes(selected) && revealed.includes(a.id)) ??
    shownAreas.find((a) => !progress.opened.includes(a.target));
  const steps = hintArea ? (hintSteps[hintArea.id] ?? 0) : 0;
  const openHint = () => hintArea && setHintSteps((h) => ({ ...h, [hintArea.id]: Math.min(3, (h[hintArea.id] ?? 0) + 1) }));

  const toast = (e: GameEvent) => {
    if (e.kind === 'opened') return t('ui.toastOpened', { name: name(e.device) });
    if (e.kind === 'weapon') return t('ui.toastWeapon', { weapon: t(`weapon.${e.weapon}`) });
    if (e.kind === 'revealed') return t('ui.toastRevealed', { area: t(world.areas.find((a) => a.id === e.area)?.name ?? e.area) });
    const g = world.gimmicks.find((x) => x.when === e.device);
    return g?.effect.kind === 'powerOn' ? g.effect.devices.map((d) => t('ui.toastPowered', { name: name(d) })).join(' / ') : name(e.device);
  };
  const showEnding = !state.intro && progress.opened.includes(world.goal) && !progress.endingSeen;

  return (
    <div className={`level map${panelOpen ? ' panel-open' : ''}`}>
      <header className="level-head">
        <h1>{t('ui.title')}</h1>
        <p className="map-progress" data-testid="progress">
          {t('ui.areasDone', { n: world.areas.filter((a) => progress.opened.includes(a.target)).length, total: world.areas.length })}
        </p>
        <button
          type="button"
          className="hint-button"
          onClick={() => {
            if (steps === 0) openHint();
            setPanelOpen(true);
          }}
        >
          {t('ui.hint')}
        </button>
        <button type="button" className="notebook-button" onClick={() => setNotebookOpen(true)}>
          {t('ui.notebook')}
        </button>
        <button type="button" className="restart-button" onClick={restart}>
          {t('ui.restart')}
        </button>
      </header>
      <div className="level-board">
        <Board
          scene={scene}
          entries={entries}
          selected={selected}
          onSelectDevice={(id) => {
            setSelected(id);
            setPanelOpen(true);
          }}
          onOctet={onOctet}
          onPaste={onPaste}
          runs={runs}
          faults={faults}
          offline={offline}
          opened={opened}
          liveLinks={liveLinks}
          areas={areas}
          fogLinks={fogLinks}
          gateways={gateways}
          focus={focus}
        />
      </div>
      <aside className="level-side" inert={phone && !panelOpen}>
        <SettingsPanel
          scene={scene}
          device={selected}
          slots={selected && scene.network.devices.some((d) => d.id === selected) ? deviceSlots(scene, entries, selected) : []}
          onOctet={onOctet}
          onPaste={onPaste}
          onClose={() => setPanelOpen(false)}
        />
        <RouteInfo device={selected} reach={selectedReach} />
        <Hints hint={hintArea?.hint} opened={steps} onOpen={openHint} />
      </aside>
      <ul className="toasts" role="status">
        {state.events.map((e, i) => (
          <li key={`${state.events.length}-${i}`}>{toast(e)}</li>
        ))}
      </ul>
      {state.intro && <Dialog title={t(`weapon.${state.intro}`)} body={t(`intro.${state.intro}`)} onClose={closeIntro} />}
      {notebookOpen && (
        <Notebook world={world} progress={progress} examples={workingExamples(world, progress)} onClose={() => setNotebookOpen(false)} />
      )}
      {showEnding && <Dialog title={t('ending.title')} body={t('ending.body')} onClose={closeEnding} />}
    </div>
  );
}

/** True at phone widths, where the side panel is a drawer. */
function usePhone(): boolean {
  const query = '(max-width: 767px)';
  const [phone, setPhone] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(query).matches);
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return;
    const m = matchMedia(query);
    const on = () => setPhone(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return phone;
}
