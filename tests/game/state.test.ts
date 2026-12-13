import { describe, it, expect } from 'vitest';
import { initialEntries, initialState, inputKey, toInputValues, isInvalid, parseOctet, pasteOctets, selectDevice, setOctet, toAttempt } from '../../src/game/state';
import { moveCount } from '../../src/levels/apply';
import { ch1_01 } from '../../src/levels/samples/ch1-01';
import { ch1_02 } from '../../src/levels/samples/ch1-02';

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

describe('play state', () => {
  it('starts from the initial octets and selects the first device with an input', () => {
    const s = initialState(ch1_01);
    expect(s).toEqual({ entries: { [inputKey(ip)]: ['192', '168', '', ''] }, selectedDevice: 'pc2' });
    expect(initialState(ch1_02).entries[inputKey(ip)]).toEqual(['192', '168', '2', '20']);
  });

  it('setOctet changes an editable box and ignores fixed boxes and unknown slots', () => {
    let s = setOctet(ch1_01.inputs, initialState(ch1_01), ip, 2, '1');
    expect(s.entries[inputKey(ip)]).toEqual(['192', '168', '1', '']);
    expect(setOctet(ch1_01.inputs, s, ip, 0, '10')).toBe(s);
    s = setOctet(ch1_01.inputs, s, { device: 'pc1', iface: 'eth0', field: 'ip' }, 3, '1');
    expect(s.entries[inputKey(ip)]).toEqual(['192', '168', '1', '']);
  });

  it('pasteOctets fills from the box onward and skips fixed boxes', () => {
    const s = pasteOctets(ch1_01.inputs, initialState(ch1_01), ip, 2, '192.168.1.20');
    expect(s.entries[inputKey(ip)]).toEqual(['192', '168', '1', '20']);
    const t = pasteOctets(ch1_01.inputs, initialState(ch1_01), ip, 2, '1.30');
    expect(t.entries[inputKey(ip)]).toEqual(['192', '168', '1', '30']);
  });

  it('toAttempt feeds moveCount: two filled blanks are two moves', () => {
    let s = setOctet(ch1_01.inputs, initialState(ch1_01), ip, 2, '1');
    s = setOctet(ch1_01.inputs, s, ip, 3, '20');
    expect(toAttempt(ch1_01, s)).toEqual({ inputs: [{ slot: ip, octets: [192, 168, 1, 20] }], tools: [] });
    expect(moveCount(ch1_01, toAttempt(ch1_01, s))).toBe(2);
  });

  it('toAttempt turns invalid text into a blank octet', () => {
    const s = setOctet(ch1_01.inputs, initialState(ch1_01), ip, 2, '300');
    expect(toAttempt(ch1_01, s).inputs[0]!.octets).toEqual([192, 168, null, null]);
  });

  it('initialEntries and toInputValues work on a list of inputs', () => {
    const entries = initialEntries(ch1_01.inputs);
    expect(entries).toEqual({ [inputKey(ip)]: ['192', '168', '', ''] });
    expect(toInputValues(ch1_01.inputs, entries)).toEqual([{ slot: ip, octets: [192, 168, null, null] }]);
  });

  it('selectDevice', () => {
    expect(selectDevice(initialState(ch1_01), 'pc1').selectedDevice).toBe('pc1');
  });
});
