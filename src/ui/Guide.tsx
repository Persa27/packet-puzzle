import { useState, type ReactNode } from 'react';
import type { Hint } from '../levels/schema';
import { t } from '../i18n';
import type { Concept, Example } from '../world/notes';
import type { Progress, World } from '../world/schema';
import { Hints } from './Hints';
import { Notebook } from './Notebook';

interface Props {
  world: World;
  progress: Progress;
  examples: Record<Concept, Example[]>;
  hint: Hint | undefined;
  hintSteps: number;
  onOpenHint: () => void;
  /** the hint is waiting for a guess of where the packet stops */
  asking?: boolean;
  onSkipGuess?: () => void;
  verdict?: string;
  /** writes out the play record (design 7.3) */
  onExport?: () => void;
  /** what this stage is about, in one line */
  lead?: string;
  /** what to do now, in one line */
  goal?: string;
  /** shown on top, such as the stage-cleared message */
  note?: ReactNode;
}

type Tab = 'hint' | 'notebook';

/**
 * The guide: always on screen beside the board (below it on phones), so hints, the review notebook and
 * the stage-cleared message never cover what the player was looking at.
 */
export function Guide({ world, progress, examples, hint, hintSteps, onOpenHint, asking, onSkipGuess, verdict, lead, goal, note, onExport }: Props) {
  const [tab, setTab] = useState<Tab>('hint');
  const [page, setPage] = useState<Concept>('ip');
  const tabs: { id: Tab; label: string }[] = [
    { id: 'hint', label: t('ui.hint') },
    { id: 'notebook', label: t('ui.notebook') },
  ];
  return (
    <section className="guide" aria-label={t('ui.guide')}>
      {note}
      {lead && !note && <p className="guide-lead">{lead}</p>}
      {goal && <p className="guide-goal">{goal}</p>}
      <div className="guide-tabs" role="tablist" aria-label={t('ui.guide')}>
        {tabs.map((x) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            id={`guide-tab-${x.id}`}
            aria-selected={tab === x.id}
            aria-controls={`guide-${x.id}`}
            className={tab === x.id ? 'is-current' : ''}
            onClick={() => setTab(x.id)}
          >
            {x.label}
          </button>
        ))}
      </div>
      <div className="guide-body" role="tabpanel" id={`guide-${tab}`} aria-labelledby={`guide-tab-${tab}`}>
        {tab === 'hint' ? (
          hint ? (
            <Hints hint={hint} opened={hintSteps} onOpen={onOpenHint} asking={asking} onSkip={onSkipGuess} verdict={verdict} />
          ) : (
            <p className="guide-none">{t('ui.hintNone')}</p>
          )
        ) : (
          <>
            <Notebook world={world} progress={progress} examples={examples} page={page} onPage={setPage} />
            {onExport && (
              <footer className="guide-record">
                <button type="button" onClick={onExport}>
                  {t('ui.recordExport')}
                </button>
                <p>{t('ui.recordNote')}</p>
              </footer>
            )}
          </>
        )}
      </div>
    </section>
  );
}
