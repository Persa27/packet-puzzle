import { useState } from 'react';
import type { Level } from '../levels/schema';
import { handCards, initialState, place, removeFrom, selectCard, selectDevice, type PlayState } from '../game/state';
import { deviceSlots } from '../game/slots';
import type { SlotRef } from '../sim/types';
import { Board } from './Board';
import { Hand } from './Hand';
import { SettingsPanel } from './SettingsPanel';

interface Props {
  level: Level;
  onExit: () => void;
}

export function LevelScreen({ level }: Props) {
  const [state, setState] = useState<PlayState>(() => initialState(level));
  const selectedCard = level.hand.find((c) => c.id === state.selectedCard) ?? null;

  const onSlot = (ref: SlotRef) => {
    if (!state.selectedCard) return;
    const r = place(level, state, state.selectedCard, ref);
    if (r.ok) setState(r.state);
  };

  return (
    <div className="level">
      <div className="level-board">
        <Board level={level} state={state} onSelectDevice={(id) => setState((s) => selectDevice(s, id))} />
      </div>
      <SettingsPanel
        level={level}
        device={state.selectedDevice}
        slots={state.selectedDevice ? deviceSlots(level, state, state.selectedDevice) : []}
        selectedCard={selectedCard}
        onSlot={onSlot}
        onClear={(ref) => setState((s) => removeFrom(s, ref))}
      />
      <Hand cards={handCards(level, state)} selected={state.selectedCard} onSelect={(id) => setState((s) => selectCard(s, id))} />
    </div>
  );
}
