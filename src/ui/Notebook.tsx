import { useEffect, useState } from 'react';
import { deviceName, t } from '../i18n';
import { CONCEPTS, conceptOpen, type Concept, type Example } from '../world/notes';
import type { Progress, World } from '../world/schema';

interface Props {
  world: World;
  progress: Progress;
  examples: Record<Concept, Example[]>;
  onClose: () => void;
}

/**
 * The review notebook: one page per setting the player has met, saying why it is needed, what to write
 * in it, and the values that work on this map. Settings not met yet stay hidden.
 */
export function Notebook({ world, progress, examples, onClose }: Props) {
  const [page, setPage] = useState<Concept>('ip');
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const name = (id: string) => deviceName(id, world.network.devices.find((d) => d.id === id)?.kind ?? 'pc');
  const shown = examples[page];
  return (
    <div className="dialog-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dialog notebook" role="dialog" aria-modal="true" aria-label={t('ui.notebook')}>
        <h2>{t('ui.notebook')}</h2>
        <div className="notebook-tabs" role="tablist">
          {CONCEPTS.map((c) => {
            const open = conceptOpen(progress, c);
            return (
              <button
                key={c}
                type="button"
                role="tab"
                id={`note-tab-${c}`}
                aria-selected={page === c}
                aria-controls="note-page"
                aria-label={open ? t(`note.${c}.title`) : t('ui.noteLocked')}
                disabled={!open}
                className={page === c ? 'is-current' : ''}
                onClick={() => setPage(c)}
              >
                {open ? t(`note.${c}.title`) : '？'}
              </button>
            );
          })}
        </div>
        <section className="notebook-page" role="tabpanel" id="note-page" aria-labelledby={`note-tab-${page}`}>
          <h3>{t('ui.noteWhy')}</h3>
          <p>{t(`note.${page}.why`)}</p>
          <h3>{t('ui.noteWhat')}</h3>
          <p>{t(`note.${page}.what`)}</p>
          <h3>{t('ui.noteHere')}</h3>
          {shown.length === 0 ? (
            <p className="notebook-none">{t('ui.noteNone')}</p>
          ) : (
            <ul className="notebook-examples">
              {shown.map((e) => (
                <li key={`${e.device}-${e.value}`}>
                  {`${name(e.device)} → ${e.value}`}
                  {e.owner && `（${name(e.owner)}）`}
                </li>
              ))}
            </ul>
          )}
        </section>
        <button type="button" className="notebook-close" onClick={onClose}>
          {t('ui.close')}
        </button>
      </div>
    </div>
  );
}
