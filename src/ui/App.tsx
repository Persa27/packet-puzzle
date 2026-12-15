import { useState } from 'react';
import { t } from '../i18n';
import { puzzleAreas, settle } from '../world/progress';
import { loadProgress, stageSaveKey } from '../world/save';
import { STAGES, stageById, type Stage } from '../world/stages';
import { MapScreen } from './MapScreen';
import '../theme/tokens.css';
import './styles.css';

/** The stage named in the address (?stage=2), so a stage can be opened straight from a link. */
function stageInUrl(): Stage | undefined {
  return stageById(new URLSearchParams(window.location.search).get('stage'));
}

function showInUrl(stage: Stage | undefined) {
  const url = new URL(window.location.href);
  if (stage) url.searchParams.set('stage', stage.id);
  else url.searchParams.delete('stage');
  window.history.replaceState(null, '', url);
}

/** How far a stage has got: its areas opened out of all of them. */
function stageStatus(stage: Stage) {
  const areas = puzzleAreas(stage.world);
  const total = areas.length;
  if (localStorage.getItem(stageSaveKey(stage.id)) === null) return { done: 0, total };
  const p = settle(stage.world, loadProgress(stage.world, stageSaveKey(stage.id))).progress;
  const done = areas.filter((a) => p.opened.includes(a.target)).length;
  return { done, total };
}

export function App() {
  const [stage, setStage] = useState<Stage | undefined>(stageInUrl);
  const open = (s: Stage | undefined) => {
    showInUrl(s);
    setStage(s);
  };
  if (stage) {
    const next = STAGES[STAGES.indexOf(stage) + 1];
    return <MapScreen key={stage.id} stage={stage} onExit={() => open(undefined)} onNext={next ? () => open(next) : undefined} />;
  }
  return (
    <main className="select">
      <header className="select-head">
        <h1>{t('ui.title')}</h1>
        <p className="subtitle">{t('ui.subtitle')}</p>
      </header>
      <ol className="stage-list">
        {STAGES.map((s) => {
          const { done, total } = stageStatus(s);
          const status = done === total ? t('ui.stageCleared') : done > 0 ? t('ui.stageProgress', { n: done, total }) : '';
          return (
            <li key={s.id}>
              <button type="button" className={`stage-card${done === total ? ' is-cleared' : ''}`} onClick={() => open(s)}>
                <span className="stage-num">{t('ui.stageNum', { n: s.id })}</span>
                <span className="stage-title">{t(s.title)}</span>
                <span className="stage-lead">{t(s.lead)}</span>
                {status && <span className="stage-status">{status}</span>}
              </button>
            </li>
          );
        })}
      </ol>
    </main>
  );
}
