import type { Level } from '../levels/schema';
import type { SlotView } from '../game/slots';
import type { SlotRef } from '../sim/types';
import { deviceName, t } from '../i18n';
import { OctetInput } from './OctetInput';

interface Props {
  level: Level;
  device: string | null;
  slots: SlotView[];
  onOctet: (ref: SlotRef, index: number, text: string) => void;
  onPaste: (ref: SlotRef, index: number, text: string) => void;
  onClose?: () => void;
}

const slotId = (r: SlotRef) => `${r.device}:${r.iface}:${r.field}`;

export function SettingsPanel({ level, device, slots, onOctet, onPaste, onClose }: Props) {
  const d = level.network.devices.find((x) => x.id === device);
  const multiIface = (d?.interfaces.length ?? 0) > 1;
  const name = d ? deviceName(d.id, d.kind) : '';
  return (
    <section className="panel" aria-label={t('ui.settings')}>
      <header className="panel-head">
        <h2>{d ? name : t('ui.settings')}</h2>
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
          return (
            <li key={slotId(s.ref)} className={`slot${s.input ? ' is-input' : ' is-fixed'}`} data-field={s.ref.field}>
              <span className="slot-label">
                {label}
                {multiIface && <small> {s.ref.iface}</small>}
                {!s.input && <span className="slot-lock">{t('ui.locked')}</span>}
              </span>
              {s.input ? (
                <OctetInput
                  label={`${name} の ${label}`}
                  texts={s.input.texts}
                  editable={s.input.editable}
                  onChange={(i, text) => onOctet(s.ref, i, text)}
                  onPaste={(i, text) => onPaste(s.ref, i, text)}
                />
              ) : (
                <span className="slot-value">{shown}</span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
