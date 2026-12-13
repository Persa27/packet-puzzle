import { t } from '../i18n';

interface Props {
  title?: string;
  body: string;
  onClose: () => void;
}

/** Piko speaks: one message and an OK button. */
export function Dialog({ title, body, onClose }: Props) {
  return (
    <div className="dialog-backdrop">
      <div className="dialog" role="dialog" aria-modal="true" aria-label={t('ui.piko')}>
        <p className="dialog-speaker">{t('ui.piko')}</p>
        {title && <h2>{title}</h2>}
        <p>{body}</p>
        <button type="button" autoFocus onClick={onClose}>
          {t('ui.ok')}
        </button>
      </div>
    </div>
  );
}
