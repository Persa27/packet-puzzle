import { useEffect, useRef, useState } from 'react';
import { DndContext, DragOverlay, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import type { Level } from '../levels/schema';
import { applyAttempt, moveCount } from '../levels/apply';
import { evaluateGoals, type GoalResult } from '../levels/goals';
import { handCards, initialState, place, removeFrom, selectCard, selectDevice, toAttempt, type PlayState } from '../game/state';
import { deviceSlots } from '../game/slots';
import type { SlotRef } from '../sim/types';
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
  const [results, setResults] = useState<GoalResult[] | null>(null);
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
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const selectedCard = level.hand.find((c) => c.id === state.selectedCard) ?? null;
  const cleared = results !== null && results.every((r) => r.met);

  const update = (next: PlayState) => {
    setState(next);
    setResults(null);
  };

  const putCard = (cardId: string, ref: SlotRef) => {
    const r = place(level, state, cardId, ref);
    if (r.ok) update({ ...r.state, selectedDevice: ref.device });
  };

  const dropOnDevice = (cardId: string, device: string) => {
    const card = level.hand.find((c) => c.id === cardId);
    const candidates = deviceSlots(level, state, device).filter((s) => !s.locked && s.ref.field === card?.kind);
    const target = candidates.find((s) => s.value === undefined) ?? candidates[0];
    if (target) putCard(cardId, target.ref);
    else setState((s) => selectDevice(s, device));
  };

  const onDragEnd = (e: DragEndEvent) => {
    setDragging(null);
    const drop = e.over ? parseDropKey(String(e.over.id)) : null;
    if (!drop) return;
    const cardId = String(e.active.id);
    if ('slot' in drop) putCard(cardId, drop.slot);
    else dropOnDevice(cardId, drop.device);
  };

  const onSend = () => {
    const net = applyAttempt(level, toAttempt(state));
    setResults(evaluateGoals(net, level.goals));
    setState((s) => ({ ...s, sends: s.sends + 1 }));
    setPanelOpen(true); // phone: the result is in the drawer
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
          />
        </div>
        <aside className="level-side">
          <SettingsPanel
            level={level}
            device={state.selectedDevice}
            slots={state.selectedDevice ? deviceSlots(level, state, state.selectedDevice) : []}
            selectedCard={selectedCard}
            onSlot={(ref) => state.selectedCard && putCard(state.selectedCard, ref)}
            onClear={(ref) => update(removeFrom(state, ref))}
            onClose={() => setPanelOpen(false)}
          />
          <Goals goals={level.goals} results={results} />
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
          <button type="button" className="send" onClick={onSend}>
            {t('ui.send')}
          </button>
        </footer>
        {cleared && (
          <div className="clear-banner" role="status">
            <p className="clear-title">{t('ui.cleared')}</p>
            <p>{t('ui.moves', { moves: moveCount(toAttempt(state)), par: level.par })}</p>
            <button type="button" onClick={onExit}>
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
