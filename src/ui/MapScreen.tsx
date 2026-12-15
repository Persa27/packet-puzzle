import { useEffect, useMemo, useRef, useState } from 'react';
import { gatewayLinks } from '../game/gateway';
import { packetRun } from '../game/packet';
import { deviceName, t } from '../i18n';
import type { SlotRef } from '../sim/types';
import { workingExamples } from '../world/notes';
import { appendLog, clearLog, emptyLog, loadLog, LOG_KEY, saveLog, summarize, type LogEntry } from '../world/playLog';
import { reachability } from '../world/reach';
import { initialProgress, pasteInto, puzzleAreas, settle, typeOctet, type GameEvent } from '../world/progress';
import { clearProgress, loadProgress, saveProgress, stageSaveKey } from '../world/save';
import { simNetwork, startFocus, visibleDevices, visibleScene } from '../world/scene';
import type { Progress, World } from '../world/schema';
import type { Stage } from '../world/stages';
import { Board, linkKey } from './Board';
import { Guide } from './Guide';
import { RouteInfo } from './RouteInfo';

interface Props {
  stage: Stage;
  /** back to the stage list */
  onExit: () => void;
  /** on to the next stage, if there is one */
  onNext?: () => void;
}

interface State {
  progress: Progress;
  /** the latest events, newest last */
  events: GameEvent[];
  /** the area the view last moved to */
  focus: string | null;
}

const MAX_TOASTS = 3;
const TOAST_MS = 4000;
const FOG_LEN = 70;

function start(world: World, p: Progress): State {
  const progress = settle(world, p).progress;
  return { progress, events: [], focus: startFocus(world, progress) };
}

/** The newest area revealed among the events, else the current focus. */
function nextFocus(events: GameEvent[], current: string | null): string | null {
  const last = [...events].reverse().find((e) => e.kind === 'revealed');
  return last?.kind === 'revealed' ? last.area : current;
}

/** One stage: typing opens routes, and the stage is cleared once every area is reached. */
export function MapScreen({ stage, onExit, onNext }: Props) {
  const world = stage.world;
  const saveKey = stageSaveKey(stage.id);
  const puzzles = useMemo(() => puzzleAreas(world), [world]);
  const logKey = `${LOG_KEY}.stage${stage.id}`;
  const [state, setState] = useState<State>(() => start(world, loadProgress(world, saveKey)));
  const { progress } = state;
  const [selected, setSelected] = useState<string | null>(null);
  const [hintSteps, setHintSteps] = useState<Record<string, number>>({});
  /** the area whose hint waits for a guess of where the packet stops */
  const [asking, setAsking] = useState<string | null>(null);
  /** how each area's guess went */
  const [verdicts, setVerdicts] = useState<Record<string, string>>({});
  /** keeps the hint on the area just guessed about, until another device is picked */
  const [pin, setPin] = useState<string | null>(null);

  useEffect(() => saveProgress(progress, saveKey), [progress, saveKey]);
  // The play record for playtests (design 7.3), kept on this device only.
  const [savedLog] = useState(() => loadLog(Date.now(), logKey));
  const log = useRef(savedLog);
  const record = (entry: LogEntry) => {
    log.current = appendLog(log.current, entry, Date.now());
    saveLog(log.current, logKey);
  };
  const loggedOpen = useRef(new Set(progress.opened));
  useEffect(() => {
    for (const d of progress.opened) {
      if (loggedOpen.current.has(d)) continue;
      loggedOpen.current.add(d);
      record({ kind: 'opened', device: d });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress.opened]);
  const exportRecord = () => {
    const body = JSON.stringify({ summary: summarize(world, log.current), events: log.current.events }, null, 2);
    const url = URL.createObjectURL(new Blob([body], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `hello-packet-record-stage${stage.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };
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
        focus: nextFocus(r.events, s.focus),
      };
    });
  const onOctet = (ref: SlotRef, index: number, text: string) => update((p) => typeOctet(world, p, ref, index, text));
  const onPaste = (ref: SlotRef, index: number, text: string) => update((p) => pasteInto(world, p, ref, index, text));
  const restart = () => {
    if (!window.confirm(t('ui.restartConfirm'))) return;
    clearProgress(saveKey);
    setSelected(null);
    setHintSteps({});
    setAsking(null);
    setVerdicts({});
    setPin(null);
    clearLog(logKey);
    log.current = emptyLog(Date.now());
    const fresh = start(world, initialProgress(world));
    loggedOpen.current = new Set(fresh.progress.opened);
    setState(fresh);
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

  const extent = (devices: string[]) => {
    const ps = devices.map((id) => world.layout[id] ?? { x: 0, y: 0 });
    const xs = ps.map((p) => p.x);
    const ys = ps.map((p) => p.y);
    return { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) };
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
  const focus = focusArea ? { ...extent(focusArea.devices), target: world.layout[focusArea.target], key: focusArea.id } : undefined;

  // Hints follow the selected device's area, else the first open puzzle.
  const hintArea =
    world.areas.find((a) => a.id === (asking ?? pin)) ??
    world.areas.find((a) => selected !== null && a.devices.includes(selected) && revealed.includes(a.id)) ??
    shownAreas.find((a) => !progress.opened.includes(a.target));
  const goalArea = shownAreas.find((a) => !progress.opened.includes(a.target));
  const steps = hintArea ? (hintSteps[hintArea.id] ?? 0) : 0;
  const showStep = (area: string, n: number) => {
    if (n > (hintSteps[area] ?? 0)) record({ kind: 'hint', area, step: n });
    setHintSteps((h) => ({ ...h, [area]: Math.max(h[area] ?? 0, n) }));
  };
  // Where the packet for an area's target stops now, if it does.
  const stuckAt = (area: { target: string }) => {
    const r = reach.get(area.target);
    return r && !r.ok ? r.result.failure?.at : undefined;
  };
  const openHint = () => {
    if (!hintArea) return;
    // Before the answer, ask where it stops (design 4.5); an area already reached just shows it.
    if (steps === 2 && stuckAt(hintArea)) setAsking(hintArea.id);
    else showStep(hintArea.id, steps + 1);
  };
  const skipGuess = () => {
    if (!asking) return;
    record({ kind: 'guess', area: asking, result: 'skipped' });
    showStep(asking, 3);
    setPin(asking);
    setAsking(null);
  };
  const pick = (id: string) => {
    setSelected(id);
    const area = asking ? world.areas.find((a) => a.id === asking) : undefined;
    const at = area && stuckAt(area);
    if (!area) {
      setPin(null);
      return;
    }
    // Solved while waiting for the guess: nothing stops any more, so just show the answer.
    if (!at) {
      showStep(area.id, 3);
      setAsking(null);
      setPin(null);
      return;
    }
    record({ kind: 'guess', area: area.id, result: id === at ? 'right' : 'wrong' });
    setVerdicts((v) => ({ ...v, [area.id]: t(id === at ? 'ui.predictRight' : 'ui.predictWrong', { name: name(at) }) }));
    showStep(area.id, 3);
    setPin(area.id);
    setAsking(null);
  };

  const toast = (e: GameEvent) => {
    if (e.kind === 'opened') return t('ui.toastOpened', { name: name(e.device) });
    if (e.kind === 'weapon') return t('ui.toastWeapon', { weapon: t(`weapon.${e.weapon}`) });
    if (e.kind === 'revealed') return t('ui.toastRevealed', { area: t(world.areas.find((a) => a.id === e.area)?.name ?? e.area) });
    const g = world.gimmicks.find((x) => x.when === e.device);
    return g?.effect.kind === 'powerOn' ? g.effect.devices.map((d) => t('ui.toastPowered', { name: name(d) })).join(' / ') : name(e.device);
  };
  const cleared = world.areas.every((a) => progress.opened.includes(a.target));
  // The devices to set now: those with a field to type in the area being worked on, and the one the
  // packet for that area stops at, when it has a field to type in.
  const typed = new Set(scene.inputs.map((i) => i.slot.device));
  const targets = new Set<string>();
  if (goalArea) {
    for (const d of goalArea.devices) if (typed.has(d)) targets.add(d);
    const slot = reach.get(goalArea.target)?.result.failure?.slot;
    if (slot && typed.has(slot.device)) targets.add(slot.device);
  }

  return (
    <div className="level map">
      <header className="level-head">
        <button type="button" className="back-button" onClick={onExit}>
          {t('ui.stageSelect')}
        </button>
        <h1>
          <span className="level-num">{t('ui.stageNum', { n: stage.id })}</span>
          {t(stage.title)}
        </h1>
        <p className="map-progress" data-testid="progress">
          <span className="map-progress-label">{t('ui.areasDoneLabel')} </span>
          {t('ui.areasDoneCount', { n: puzzles.filter((a) => progress.opened.includes(a.target)).length, total: puzzles.length })}
        </p>
        <button type="button" className="restart-button" onClick={restart}>
          {t('ui.restart')}
        </button>
      </header>
      <div className="level-board">
        <Board
          scene={scene}
          entries={entries}
          selected={selected}
          onSelectDevice={pick}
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
          targets={targets}
        />
        <ul className="toasts" role="status">
          {state.events.map((e, i) => (
            <li key={`${state.events.length}-${i}`}>{toast(e)}</li>
          ))}
        </ul>
      </div>
      <aside className="level-side">
        <RouteInfo device={selected} reach={selectedReach} />
        <Guide
          world={world}
          progress={progress}
          examples={workingExamples(world, progress)}
          hint={hintArea?.hint}
          hintSteps={steps}
          onOpenHint={openHint}
          asking={asking !== null && asking === hintArea?.id}
          onSkipGuess={skipGuess}
          verdict={hintArea ? verdicts[hintArea.id] : undefined}
          onExport={exportRecord}
          lead={t(stage.lead)}
          goal={goalArea ? t('ui.goal', { name: name(goalArea.target) }) : undefined}
          note={
            cleared ? (
              <section className="stage-clear" aria-label={t('ui.stageClearTitle')}>
                <h2>{t('ui.stageClearTitle')}</h2>
                <p>{t(stage.clear)}</p>
                <div className="stage-clear-actions">
                  {onNext && (
                    <button type="button" className="stage-next" onClick={onNext}>
                      {t('ui.stageNext')}
                    </button>
                  )}
                  <button type="button" onClick={onExit}>
                    {t('ui.stageBack')}
                  </button>
                </div>
              </section>
            ) : undefined
          }
        />
      </aside>
    </div>
  );
}
