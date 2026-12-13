import { useState } from 'react';
import { t } from '../i18n';
import { world } from '../world/map';
import { MapScreen } from './MapScreen';
import '../theme/tokens.css';
import './styles.css';

export function App() {
  const [playing, setPlaying] = useState(false);
  if (playing) return <MapScreen world={world} />;
  return (
    <main className="select">
      <header className="select-head">
        <h1>{t('ui.title')}</h1>
        <p className="subtitle">{t('ui.subtitle')}</p>
      </header>
      <button type="button" className="play-button" onClick={() => setPlaying(true)}>
        {t('ui.play')}
      </button>
    </main>
  );
}
