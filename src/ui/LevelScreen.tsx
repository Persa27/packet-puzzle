import { useEffect, useMemo, useRef, useState } from 'react';
import { DndContext, DragOverlay, MouseSensor, TouchSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import type { Level } from '../levels/schema';
import { applyAttempt, moveCount } from '../levels/apply';
import { evaluateGoals } from '../levels/goals';
import { packetRun, type PacketRun } from '../game/packet';
import { dropTarget, handCards, initialState, place, removeFrom, selectCard, selectDevice, toAttempt, type PlayState } from '../game/state';
import { deviceSlots } from '../game/slots';
import type { SlotRef } from '../sim/types';
import type { Network } from '../sim/types';
import { t } from '../i18n';
import { Board } from './Board';
import { Hand } from './Hand';
import { SettingsPanel } from './SettingsPanel';
import { Goals } from './Goals';
import { parseDropKey } from './dnd';

interface Props {
  level: Level;
  onExit: () => void;
}

export function LevelScreen({ level, onExit }: Props) {
  const [state, setState] = useState<PlayState>(() => initialState(level));
  const [dragging, setDragging] = useState<string | null>(null);
  // Phone only: the settings drawer. It opens when the player taps a device or picks a card.
  const [panelOpen, setPanelOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const footRef = useRef<HTMLElement>(null);
  // Phone layout: the settings drawer stops just above the hand, whose height varies.
  useEffect(() => {
    const foot = footRef.current;
    const root = rootRef.current;
    if (!foot || !root || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => root.style.setProperty('--foot-h', `${foot.offsetHeight}px`));
    ro.observe(foot);
    return () => ro.disconnect();
  }, []);
  // Mouse: a 6px move starts a drag. Touch: press and hold, so a swipe still scrolls the hand.
  const phone = usePhone();
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
  );

  const selectedCard = level.hand.find((c) => c.id === state.selectedCard) ?? null;

  // The network is simulated on every change; the packet animation plays the result over and over.
  const placements = state.placements;
  const sim = useMemo(() => {
    const net: Network = applyAttempt(level, { placements, tools: [] });
    const results = evaluateGoals(net, level.goals);
    return { results, runs: results.map((r) => packetRun(net, r.result)) };
  }, [level, placements]);
  // Goals whose packet has been seen arriving (or, for a block goal, stopping) in the current runs.
  const [seen, setSeen] = useState<{ runs: PacketRun[]; goals: ReadonlySet<number> }>({ runs: [], goals: new Set() });
  const onMilestone = (runs: PacketRun[], goal: number) =>
    setSeen((s) => ({ runs, goals: new Set(s.runs === runs ? [...s.goals, goal] : [goal]) }));
  const seenGoals = seen.runs === sim.runs ? seen.goals : new Set<number>();
  const cleared = sim.results.every((r, i) => r.met && seenGoals.has(i));
  const faults = sim.results.flatMap((r) => (!r.met && r.result.failure?.slot ? [r.result.failure.slot] : []));

  const update = (next: PlayState) => setState(next);

  const putCard = (cardId: string, ref: SlotRef) => {
    const r = place(level, state, cardId, ref);
    if (r.ok) update({ ...r.state, selectedDevice: ref.device });
  };

  const dropOnDevice = (cardId: string, device: string) => {
    const target = dropTarget(level, state, cardId, device);
    if (target) putCard(cardId, target);
    else {
      setState((s) => selectDevice(s, device));
      setPanelOpen(true);
    }
  };

  const onDragEnd = (e: DragEndEvent) => {
    setDragging(null);
    const drop = e.over ? parseDropKey(String(e.over.id)) : null;
    if (!drop) return;
    const cardId = String(e.active.id);
    if ('slot' in drop) putCard(cardId, drop.slot);
    else dropOnDevice(cardId, drop.device);
  };

  const draggingCard = level.hand.find((c) => c.id === dragging);

  return (
    <DndContext sensors={sensors} onDragStart={(e) => setDragging(String(e.active.id))} onDragEnd={onDragEnd} onDragCancel={() => setDragging(null)}>
      <div ref={rootRef} className={`level${panelOpen ? ' panel-open' : ''}`}>
        <header className="level-head">
          <button type="button" className="back" onClick={onExit}>
            {t('ui.backToSelect')}
          </button>
          <h1>{t(level.title)}</h1>
        </header>
        <div className="level-board">
          <Board
            level={level}
            state={state}
            onSelectDevice={(id) => {
              setState((s) => selectDevice(s, id));
              setPanelOpen(true);
            }}
            selectedCard={selectedCard}
            runs={sim.runs}
            onMilestone={onMilestone}
            faults={faults}
            onSlot={(ref) => {
              if (state.selectedCard) putCard(state.selectedCard, ref);
              else setState((s) => selectDevice(s, ref.device));
            }}
          />
        </div>
        <aside className="level-side" inert={phone && !panelOpen}>
          <SettingsPanel
            level={level}
            device={state.selectedDevice}
            slots={state.selectedDevice ? deviceSlots(level, state, state.selectedDevice) : []}
            selectedCard={selectedCard}
            onSlot={(ref) => state.selectedCard && putCard(state.selectedCard, ref)}
            onClear={(ref) => update(removeFrom(state, ref))}
            onClose={() => setPanelOpen(false)}
          />
          <Goals level={level} goals={level.goals} results={sim.results} />
        </aside>
        <div className="level-log" aria-label={t('ui.log')}>
          <span>{t('ui.logSoon')}</span>
        </div>
        <footer ref={footRef} className="level-foot">
          <Hand cards={handCards(level, state)} selected={state.selectedCard} onSelect={(id) => {
              setState((s) => selectCard(s, id));
              setPanelOpen(true);
            }}
          />
        </footer>
        {cleared && (
          <div className="clear-banner" role="status">
            <p className="clear-title">{t('ui.cleared')}</p>
            <p>{t('ui.moves', { moves: moveCount(toAttempt(state)), par: level.par })}</p>
            <button type="button" autoFocus onClick={onExit}>
              {t('ui.backToSelect')}
            </button>
          </div>
        )}
      </div>
      <DragOverlay>
        {draggingCard && (
          <div className="card is-overlay" data-kind={draggingCard.kind}>
            <span className="card-kind">{t(`field.${draggingCard.kind}`)}</span>
            <span className="card-value">{draggingCard.kind === 'dhcp' ? 'ON' : draggingCard.value}</span>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

/** True at phone widths, where the settings panel is a drawer. */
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
