import type { Hint } from '../levels/schema';
import { t } from '../i18n';

interface Props {
  hint: Hint | undefined;
  /** how many steps are open: 0 to 3 */
  opened: number;
  onOpen: () => void;
}

const STEPS = [
  { key: 'where', title: 'ui.hintWhere', button: 'ui.hintOpen1' },
  { key: 'concept', title: 'ui.hintConcept', button: 'ui.hintOpen2' },
  { key: 'action', title: 'ui.hintAction', button: 'ui.hintOpen3' },
] as const;

/** Piko's three-step hint (design 7.1): where to look, the idea behind it, then the answer and why. */
export function Hints({ hint, opened, onOpen }: Props) {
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
            <p>{t(hint[s.key])}</p>
          </li>
        ))}
      </ol>
      {next && (
        <button type="button" className="hint-next" onClick={onOpen}>
          {t(next.button)}
        </button>
      )}
    </section>
  );
}
