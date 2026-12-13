import { describe, it, expect } from 'vitest';
import { initialEntries, inputKey, toInputValues, isInvalid, parseOctet, pasteOctets, setOctet } from '../../src/game/state';
import { ch1_01, ch1_02 } from '../helpers/scenes';

const start = () => ({ entries: initialEntries(ch1_01.inputs) });

const ip = { device: 'pc2', iface: 'eth0', field: 'ip' } as const;

describe('parseOctet', () => {
  it.each([
    ['0', 0],
    ['255', 255],
    ['010', 10],
    ['', null],
    ['256', null],
    ['-1', null],
    ['1.5', null],
    ['abc', null],
    ['1000', null],
  ] as const)('%j → %j', (text, expected) => {
    expect(parseOctet(text)).toBe(expected);
  });
  it('isInvalid is true only for non-empty text that does not parse', () => {
    expect(isInvalid('')).toBe(false);
    expect(isInvalid('20')).toBe(false);
    expect(isInvalid('300')).toBe(true);
  });
});

describe('typed entries', () => {
  it('start from the initial octets', () => {
    expect(initialEntries(ch1_01.inputs)).toEqual({ [inputKey(ip)]: ['192', '168', '', ''] });
    expect(initialEntries(ch1_02.inputs)[inputKey(ip)]).toEqual(['192', '168', '2', '20']);
  });

  it('setOctet changes an editable box and ignores fixed boxes and unknown slots', () => {
    let s = setOctet(ch1_01.inputs, start(), ip, 2, '1');
    expect(s.entries[inputKey(ip)]).toEqual(['192', '168', '1', '']);
    expect(setOctet(ch1_01.inputs, s, ip, 0, '10')).toBe(s);
    s = setOctet(ch1_01.inputs, s, { device: 'pc1', iface: 'eth0', field: 'ip' }, 3, '1');
    expect(s.entries[inputKey(ip)]).toEqual(['192', '168', '1', '']);
  });

  it('pasteOctets fills from the box onward and skips fixed boxes', () => {
    const s = pasteOctets(ch1_01.inputs, start(), ip, 2, '192.168.1.20');
    expect(s.entries[inputKey(ip)]).toEqual(['192', '168', '1', '20']);
    const t = pasteOctets(ch1_01.inputs, start(), ip, 2, '1.30');
    expect(t.entries[inputKey(ip)]).toEqual(['192', '168', '1', '30']);
  });

  it('toInputValues reads typed octets and turns invalid text into a blank', () => {
    let s = setOctet(ch1_01.inputs, start(), ip, 2, '1');
    s = setOctet(ch1_01.inputs, s, ip, 3, '20');
    expect(toInputValues(ch1_01.inputs, s.entries)).toEqual([{ slot: ip, octets: [192, 168, 1, 20] }]);
    const bad = setOctet(ch1_01.inputs, start(), ip, 2, '300');
    expect(toInputValues(ch1_01.inputs, bad.entries)[0]!.octets).toEqual([192, 168, null, null]);
  });
});
