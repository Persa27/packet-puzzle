import { t } from '../i18n';
import type { Reach } from '../world/reach';

interface Props {
  /** the selected device, if any */
  device: string | null;
  reach: Reach | undefined;
}

/** Whether a packet gets to the selected device, and if not, why. */
export function RouteInfo({ device, reach }: Props) {
  let text: string;
  let ok = false;
  let sign = '';
  if (!device) text = t('ui.routePick');
  else if (!reach) text = t('ui.routeNone');
  else if (reach.ok) {
    ok = true;
    sign = '✓';
    text = t('ui.routeOpen');
  } else {
    sign = '✕';
    const reason = reach.result.failure?.reason;
    text = reason ? t(`failure.${reason}`) : t('ui.routeNone');
  }
  return (
    <section className={`route-info${ok ? ' is-open' : ''}`} aria-label={t('ui.route')}>
      <h2>{t('ui.route')}</h2>
      <p>
        {sign && (
          <span className="route-sign" aria-hidden="true">
            {sign}{' '}
          </span>
        )}
        {text}
      </p>
    </section>
  );
}
