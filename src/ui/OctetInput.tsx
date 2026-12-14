import { useRef } from 'react';
import { isInvalid } from '../game/state';

export type OctetRole = 'network' | 'host' | 'mixed';

interface Props {
  /** e.g. 'PC2 の IP アドレス'; each box is labelled '<label> 第N オクテット' */
  label: string;
  texts: string[];
  editable: boolean[];
  onChange: (index: number, text: string) => void;
  onPaste: (index: number, text: string) => void;
  /** network/host role of each octet (Task 6) */
  roles?: OctetRole[] | null;
}

/**
 * An address as 4 octet boxes. Fixed octets are plain text; editable ones are number inputs.
 * A dot, Enter or a third digit moves on to the next editable box. The keyboard asked for has a dot key.
 */
export function OctetInput({ label, texts, editable, onChange, onPaste }: Props) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const focusAfter = (index: number) => {
    for (let i = index + 1; i < 4; i++) {
      const el = refs.current[i];
      if (editable[i] && el) {
        el.focus();
        el.select();
        return;
      }
    }
  };
  return (
    <span className="octets">
      {[0, 1, 2, 3].map((i) => {
        const text = texts[i] ?? '';
        return (
          <span key={i} className="octet-cell">
            {i > 0 && <span className="octet-dot">.</span>}
            {editable[i] ? (
              <input
                ref={(el) => {
                  refs.current[i] = el;
                }}
                className="octet is-editable"
                type="text"
                inputMode="decimal"
                enterKeyHint="next"
                autoComplete="off"
                maxLength={3}
                value={text}
                aria-label={`${label} 第${i + 1}オクテット`}
                aria-invalid={isInvalid(text)}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v.endsWith('.')) {
                    onChange(i, v.slice(0, -1));
                    focusAfter(i);
                    return;
                  }
                  onChange(i, v);
                  if (/^\d{3}$/.test(v)) focusAfter(i);
                }}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter') return;
                  e.preventDefault();
                  focusAfter(i);
                }}
                onPaste={(e) => {
                  const pasted = e.clipboardData.getData('text');
                  if (!pasted.includes('.')) return;
                  e.preventDefault();
                  onPaste(i, pasted);
                }}
              />
            ) : (
              <span className="octet is-fixed">{text}</span>
            )}
          </span>
        );
      })}
    </span>
  );
}
