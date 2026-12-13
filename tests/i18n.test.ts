import { describe, it, expect } from 'vitest';
import { t, ja, deviceName } from '../src/i18n';
import { FAILURE_CODES, PROTOCOLS } from '../src/sim/types';
import { levels } from '../src/levels';

describe('t', () => {
  it('returns the Japanese text for a key', () => {
    expect(t('ui.goals')).toBe('ゴール');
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
  it('has a clear explanation for every level', () => {
    for (const l of levels) expect(ja[`why.${l.id}`], l.id).toBeDefined();
  });
  it('has every level title and hint key', () => {
    for (const l of levels) {
      expect(ja[l.title], l.title).toBeDefined();
      for (const h of l.hints) for (const k of [h.where, h.concept, h.action]) expect(ja[k], k).toBeDefined();
    }
  });
});

describe('Japanese names', () => {
  it('names devices in Japanese', () => {
    expect(deviceName('pc1', 'pc')).toBe('PC1');
    expect(deviceName('r1', 'router')).toBe('ルーター1');
    expect(deviceName('sw', 'switch')).toBe('スイッチ');
    expect(deviceName('internet', 'internet')).toBe('インターネット');
    expect(deviceName('server', 'server')).toBe('サーバー');
    expect(deviceName('cam2', 'camera')).toBe('カメラ2');
  });
  it('names every protocol', () => {
    for (const p of PROTOCOLS) expect(ja[`protocol.${p}`], p).toBeDefined();
  });
});
