import type { Scene } from '../game/scene';
import type { SlotView } from '../game/slots';
import type { SlotRef } from '../sim/types';
import { deviceName, fieldLabel, t } from '../i18n';
import { OctetInput } from './OctetInput';

interface Props {
  scene: Scene;
  device: string | null;
  slots: SlotView[];
  onOctet: (ref: SlotRef, index: number, text: string) => void;
  onPaste: (ref: SlotRef, index: number, text: string) => void;
}

const slotId = (r: SlotRef) => `${r.device}:${r.iface}:${r.field}`;

export function SettingsPanel({ scene, device, slots, onOctet, onPaste }: Props) {
  const d = scene.network.devices.find((x) => x.id === device);
  // Nothing to show before a device is picked; the space goes to the guide.
  if (!d) return null;
  const name = deviceName(d.id, d.kind);
  const multiIface = d.interfaces.length > 1;
  const router = d.kind === 'router' || d.kind === 'internet';
  return (
    <section className="panel" aria-label={t('ui.settings')}>
      <header className="panel-head">
        <h2>{name}</h2>
      </header>
      {slots.length === 0 && <p className="panel-note">{t('ui.noSlots')}</p>}
      <ul className="slots">
        {slots.map((s) => {
          const label = fieldLabel(s.ref.field, router);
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
