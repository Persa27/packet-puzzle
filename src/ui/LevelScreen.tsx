import { useEffect, useMemo, useState } from 'react';
import type { Level } from '../levels/schema';
import { applyAttempt, moveCount } from '../levels/apply';
import { evaluateGoals } from '../levels/goals';
import { packetRun, type PacketRun } from '../game/packet';
import { initialState, pasteOctets, selectDevice, setOctet, toAttempt, type PlayState } from '../game/state';
import { deviceSlots } from '../game/slots';
import type { SlotRef } from '../sim/types';
import type { Network } from '../sim/types';
import { t } from '../i18n';
import { Board } from './Board';
import { SettingsPanel } from './SettingsPanel';
import { Goals } from './Goals';
import { Hints } from './Hints';

interface Props {
  level: Level;
  onExit: () => void;
}

export function LevelScreen({ level, onExit }: Props) {
  const [state, setState] = useState<PlayState>(() => initialState(level));
  // Phone only: the settings drawer. It opens when the player taps a device or the hint button.
  const [panelOpen, setPanelOpen] = useState(false);
  // Hint steps opened so far (0-3). Kept for the whole attempt; ★2 will read it (design 5.5).
  const [hintSteps, setHintSteps] = useState(0);
  const phone = usePhone();

  // The network is simulated on every change; the packet animation plays the result over and over.
  const entries = state.entries;
  const attempt = useMemo(() => toAttempt(level, { entries, selectedDevice: null }), [level, entries]);
  const sim = useMemo(() => {
    const net: Network = applyAttempt(level, attempt);
    const results = evaluateGoals(net, level.goals);
    return { results, runs: results.map((r) => packetRun(net, r.result)) };
  }, [level, attempt]);
  // Goals whose packet has been seen arriving (or, for a block goal, stopping) in the current runs.
  const [seen, setSeen] = useState<{ runs: PacketRun[]; goals: ReadonlySet<number> }>({ runs: [], goals: new Set() });
  const onMilestone = (runs: PacketRun[], goal: number) =>
    setSeen((s) => ({ runs, goals: new Set(s.runs === runs ? [...s.goals, goal] : [goal]) }));
  const seenGoals = seen.runs === sim.runs ? seen.goals : new Set<number>();
  const cleared = sim.results.every((r, i) => r.met && seenGoals.has(i));
  const faults = sim.results.flatMap((r) => (!r.met && r.result.failure?.slot ? [r.result.failure.slot] : []));

  const onOctet = (ref: SlotRef, index: number, text: string) => setState((s) => setOctet(level.inputs, s, ref, index, text));
  const onPaste = (ref: SlotRef, index: number, text: string) => setState((s) => pasteOctets(level.inputs, s, ref, index, text));

  return (
    <div className={`level${panelOpen ? ' panel-open' : ''}`}>
      <header className="level-head">
        <button type="button" className="back" onClick={onExit}>
          {t('ui.backToSelect')}
        </button>
        <h1>{t(level.title)}</h1>
        {level.hints.length > 0 && (
          <button
            type="button"
            className="hint-button"
            onClick={() => {
              setHintSteps((n) => Math.max(n, 1));
              setPanelOpen(true);
            }}
          >
            {t('ui.hint')}
          </button>
        )}
      </header>
      <div className="level-board">
        <Board
          scene={level}
          entries={state.entries}
          selected={state.selectedDevice}
          onSelectDevice={(id) => {
            setState((s) => selectDevice(s, id));
            setPanelOpen(true);
          }}
          runs={sim.runs}
          onMilestone={onMilestone}
          faults={faults}
          onOctet={onOctet}
          onPaste={onPaste}
        />
      </div>
      <aside className="level-side" inert={phone && !panelOpen}>
        <SettingsPanel
          scene={level}
          device={state.selectedDevice}
          slots={state.selectedDevice ? deviceSlots(level, state.entries, state.selectedDevice) : []}
          onOctet={onOctet}
          onPaste={onPaste}
          onClose={() => setPanelOpen(false)}
        />
        <Goals level={level} goals={level.goals} results={sim.results} />
        <Hints hint={level.hints[0]} opened={hintSteps} onOpen={() => setHintSteps((n) => Math.min(3, n + 1))} />
      </aside>
      <div className="level-log" aria-label={t('ui.log')}>
        <span>{t('ui.logSoon')}</span>
      </div>
      {cleared && (
        <div className="clear-banner" role="status">
          <p className="clear-title">{t('ui.cleared')}</p>
          <p>{t('ui.moves', { moves: moveCount(level, attempt), par: level.par })}</p>
          <div className="why">
            <h2>{t('ui.why')}</h2>
            {t(`why.${level.id}`)
              .split('\n')
              .map((p, i) => (
                <p key={i}>{p}</p>
              ))}
          </div>
          <button type="button" autoFocus onClick={onExit}>
            {t('ui.backToSelect')}
          </button>
        </div>
      )}
    </div>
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
