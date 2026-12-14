import { deviceName, t } from '../i18n';
import { CONCEPTS, conceptOpen, type Concept, type Example } from '../world/notes';
import type { Progress, World } from '../world/schema';

interface Props {
  world: World;
  progress: Progress;
  examples: Record<Concept, Example[]>;
  page: Concept;
  onPage: (page: Concept) => void;
}

/**
 * The review notebook: one page per setting the player has met, saying why it is needed, what to write
 * in it, and the values that work on this map. Settings not met yet stay hidden.
 */
export function Notebook({ world, progress, examples, page, onPage }: Props) {
  const name = (id: string) => deviceName(id, world.network.devices.find((d) => d.id === id)?.kind ?? 'pc');
  const shown = examples[page];
  return (
    <section className="notebook" aria-label={t('ui.notebook')}>
      <div className="notebook-tabs" role="tablist" aria-label={t('ui.notebook')}>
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
              onClick={() => onPage(c)}
            >
              {open ? t(`note.${c}.title`) : '？'}
            </button>
          );
        })}
      </div>
      <div className="notebook-page" role="tabpanel" id="note-page" aria-labelledby={`note-tab-${page}`}>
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
      </div>
    </section>
  );
}
