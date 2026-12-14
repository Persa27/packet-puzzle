import type { Hint } from '../levels/schema';
import { t } from '../i18n';

interface Props {
  hint: Hint | undefined;
  /** how many steps are open: 0 to 3 */
  opened: number;
  onOpen: () => void;
  /** waiting for the player to tap where they think the packet stops, before the answer */
  asking?: boolean;
  /** shows the answer without a guess */
  onSkip?: () => void;
  /** how the guess went, shown with the answer */
  verdict?: string;
}

const STEPS = [
  { key: 'where', title: 'ui.hintWhere', button: 'ui.hintOpen1' },
  { key: 'concept', title: 'ui.hintConcept', button: 'ui.hintOpen2' },
  { key: 'action', title: 'ui.hintAction', button: 'ui.hintOpen3' },
] as const;

/**
 * Piko's three-step hint (design 7.1): where to look, the idea behind it, then the answer and why. Before the
 * answer the player may be asked to tap where they think the packet stops (design 4.5).
 */
export function Hints({ hint, opened, onOpen, asking = false, onSkip, verdict }: Props) {
  if (!hint) return null;
  const next = STEPS[opened];
  return (
    <section className="hints" aria-label={t('ui.hintTitle')}>
      <h2>{t('ui.hintTitle')}</h2>
      {opened === 0 && <p className="hints-intro">{t('ui.hintIntro')}</p>}
      <ol className="hint-steps">
        {STEPS.slice(0, opened).map((s) => (
          <li key={s.key} className={`hint-step step-${s.key}`}>
            <span className="hint-step-title">{t(s.title)}</span>
            {s.key === 'action' && verdict && <p className="hint-verdict">{verdict}</p>}
            <p>{t(hint[s.key])}</p>
          </li>
        ))}
      </ol>
      {asking ? (
        <div className="hint-ask">
          <p>{t('ui.predictAsk')}</p>
          <button type="button" className="hint-skip" onClick={onSkip}>
            {t('ui.predictSkip')}
          </button>
        </div>
      ) : next && (
        <button type="button" className="hint-next" onClick={onOpen}>
          {t(next.button)}
        </button>
      )}
    </section>
  );
}
