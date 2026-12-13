import type { Goal } from '../levels/schema';
import type { GoalResult } from '../levels/goals';
import { t } from '../i18n';

interface Props {
  goals: Goal[];
  results: GoalResult[] | null;
}

export function Goals({ goals, results }: Props) {
  return (
    <section className="goals" aria-label={t('ui.goals')}>
      <h2>{t('ui.goals')}</h2>
      <ul>
        {goals.map((g, i) => {
          const r = results?.[i];
          const reason = r && !r.met && g.expect === 'reach' && r.result.failure ? t(`failure.${r.result.failure.reason}`) : null;
          return (
            <li key={i} className="goal" data-met={r ? String(r.met) : undefined}>
              <span className="goal-flow">
                {t('ui.goalFlow', { from: g.flow.from.toUpperCase(), to: g.flow.to })}
                <small> {g.flow.protocol.toUpperCase()}</small> {t(`goal.${g.expect}`)}
              </span>
              <span className="goal-status">{r ? t(r.met ? 'ui.goalMet' : 'ui.goalNotMet') : t('ui.notSentYet')}</span>
              {reason && <span className="goal-reason">{reason}</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
