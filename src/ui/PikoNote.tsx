import { t } from '../i18n';

interface Props {
  title?: string;
  body: string;
  onClose: () => void;
}

/** Piko speaks: one message and an OK button, shown in the guide beside the board rather than over it. */
export function PikoNote({ title, body, onClose }: Props) {
  return (
    <section className="piko-note" aria-label={t('ui.piko')}>
      <p className="piko-speaker">{t('ui.piko')}</p>
      {title && <h2>{title}</h2>}
      <p>{body}</p>
      <button type="button" onClick={onClose}>
        {t('ui.ok')}
      </button>
    </section>
  );
}
