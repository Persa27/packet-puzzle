import { describe, it, expect } from 'vitest';
import { t, ja } from '../src/i18n';
import { FAILURE_CODES } from '../src/sim/types';
import { levels } from '../src/levels';

describe('t', () => {
  it('returns the Japanese text for a key', () => {
    expect(t('ui.send')).toBe('送信');
  });
  it('returns the key itself when it is missing', () => {
    expect(t('ui.__missing__')).toBe('ui.__missing__');
  });
  it('replaces {params}', () => {
    expect(t('ui.goalFlow', { from: 'pc1', to: '1.2.3.4' })).toBe('pc1 → 1.2.3.4');
  });
});

describe('catalog coverage', () => {
  it('has every failure code', () => {
    for (const code of FAILURE_CODES) expect(ja[`failure.${code}`], code).toBeDefined();
  });
  it('has every slot field', () => {
    for (const f of ['ip', 'mask', 'gateway', 'dns', 'dhcp']) expect(ja[`field.${f}`], f).toBeDefined();
  });
  it('has every level title and hint key', () => {
    for (const l of levels) {
      expect(ja[l.title], l.title).toBeDefined();
      for (const h of l.hints) for (const k of [h.where, h.concept, h.action]) expect(ja[k], k).toBeDefined();
    }
  });
});
