import type { Card, Level } from '../levels/schema';
import type { SlotView } from '../game/slots';
import type { SlotRef } from '../sim/types';
import { t } from '../i18n';
import { Droppable, slotKey } from './dnd';

interface Props {
  level: Level;
  device: string | null;
  slots: SlotView[];
  selectedCard: Card | null;
  onSlot: (ref: SlotRef) => void;
  onClear: (ref: SlotRef) => void;
  onClose?: () => void;
}

export function SettingsPanel({ level, device, slots, selectedCard, onSlot, onClear, onClose }: Props) {
  const d = level.network.devices.find((x) => x.id === device);
  const multiIface = (d?.interfaces.length ?? 0) > 1;
  return (
    <section className="panel" aria-label={t('ui.settings')}>
      <header className="panel-head">
        <h2>{d ? `${d.id.toUpperCase()}（${t(`device.${d.kind}`)}）` : t('ui.settings')}</h2>
        {onClose && (
          <button type="button" className="panel-close" onClick={onClose}>
            {t('ui.close')}
          </button>
        )}
      </header>
      {!d && <p className="panel-note">{t('ui.selectDevice')}</p>}
      {d && slots.length === 0 && <p className="panel-note">{t('ui.noSlots')}</p>}
      <ul className="slots">
        {slots.map((s) => {
          const label = t(`field.${s.ref.field}`);
          const shown = s.ref.field === 'dhcp' && s.value === 'on' ? 'ON' : (s.value ?? t('ui.empty'));
          const accepts = selectedCard ? String(!s.locked && selectedCard.kind === s.ref.field) : undefined;
          return (
            <li key={slotKey(s.ref)} className="slot-row">
              <Droppable id={slotKey(s.ref)} disabled={s.locked}>
                <button
                  type="button"
                  className="slot"
                  data-field={s.ref.field}
                  data-accepts={accepts}
                  data-filled={s.value !== undefined}
                  disabled={s.locked}
                  aria-label={`${label}${multiIface ? `（${s.ref.iface}）` : ''}: ${shown}${s.locked ? ` ${t('ui.locked')}` : ''}`}
                  onClick={() => onSlot(s.ref)}
                >
                  <span className="slot-label">
                    {label}
                    {multiIface && <small> {s.ref.iface}</small>}
                  </span>
                  <span className="slot-value">{shown}</span>
                  {s.locked && <span className="slot-lock">{t('ui.locked')}</span>}
                </button>
              </Droppable>
              {s.placed && (
                <button
                  type="button"
                  className="slot-remove"
                  aria-label={`${t('ui.remove')}（${label}）`}
                  onClick={() => onClear(s.ref)}
                >
                  {t('ui.remove')}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
