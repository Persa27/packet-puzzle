import type { Level } from '../levels/schema';
import { t } from '../i18n';

interface Props {
  levels: Level[];
  onPick: (id: string) => void;
}

export function LevelSelect({ levels, onPick }: Props) {
  return (
    <main className="select">
      <header className="select-head">
        <h1>{t('ui.title')}</h1>
        <p className="subtitle">{t('ui.subtitle')}</p>
      </header>
      <h2>{t('ui.levelSelect')}</h2>
      <ul className="select-list">
        {levels.map((l) => (
          <li key={l.id}>
            <button type="button" className="select-item" onClick={() => onPick(l.id)}>
              <span className="select-chapter">{t('ui.chapter', { n: l.chapter })}</span>
              <span className="select-title">{t(l.title)}</span>
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
