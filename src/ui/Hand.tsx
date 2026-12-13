import type { Card } from '../levels/schema';
import { t } from '../i18n';
import { Draggable } from './dnd';

interface Props {
  cards: Card[];
  selected: string | null;
  onSelect: (id: string) => void;
}

export function Hand({ cards, selected, onSelect }: Props) {
  return (
    <section className="hand" aria-label={t('ui.hand')}>
      {cards.length === 0 && <p className="hand-empty">{t('ui.handEmpty')}</p>}
      {cards.map((c) => (
        <Draggable key={c.id} id={c.id}>
          <button
            type="button"
            className="card"
            data-kind={c.kind}
            aria-pressed={selected === c.id}
            onClick={() => onSelect(c.id)}
          >
            <span className="card-kind">{t(`field.${c.kind}`)}</span>
            <span className="card-value">{c.kind === 'dhcp' ? 'ON' : c.value}</span>
          </button>
        </Draggable>
      ))}
    </section>
  );
}
