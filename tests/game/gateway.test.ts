import { describe, it, expect } from 'vitest';
import { gatewayLinks } from '../../src/game/gateway';
import { initialState, setOctet } from '../../src/game/state';
import { ch2_01 } from '../../src/levels/samples/ch2-01';
import { ch1_01 } from '../../src/levels/samples/ch1-01';
import type { Level } from '../../src/levels/schema';

const gw = { device: 'pc1', iface: 'eth0', field: 'gateway' } as const;

function typed(level: Level, octets: string[]) {
  let s = initialState(level);
  octets.forEach((o, i) => (s = setOctet(level.inputs, s, gw, i, o)));
  return s.entries;
}
const half = (a: string, b: string) => typed(ch2_01, ['192', '168', a, b]);

describe('gatewayLinks', () => {
  it('is empty while the gateway is not filled in, and for levels without a gateway input', () => {
    expect(gatewayLinks(ch2_01, initialState(ch2_01).entries)).toEqual([]);
    expect(gatewayLinks(ch1_01, initialState(ch1_01).entries)).toEqual([]);
  });
  it('points at the router inside window', () => {
    expect(gatewayLinks(ch2_01, half('1', '1'))).toEqual([{ from: 'pc1', to: 'r1', state: 'ok' }]);
  });
  it('loops back to itself', () => {
    expect(gatewayLinks(ch2_01, half('1', '10'))).toEqual([{ from: 'pc1', to: 'pc1', state: 'self' }]);
  });
  it('leaves the network', () => {
    expect(gatewayLinks(ch2_01, half('2', '1'))).toEqual([{ from: 'pc1', to: null, state: 'outside' }]);
  });
  it('finds nobody', () => {
    expect(gatewayLinks(ch2_01, half('1', '50'))).toEqual([{ from: 'pc1', to: null, state: 'nobody' }]);
  });
  it('reaches the router outside window, which is outside the network', () => {
    const open: Level = { ...ch2_01, inputs: [{ slot: gw, initial: [null, null, null, null], editable: [0, 1, 2, 3] }] };
    expect(gatewayLinks(open, typed(open, ['203', '0', '113', '2']))).toEqual([{ from: 'pc1', to: 'r1', state: 'outside' }]);
  });
  it('names a host that is not a router', () => {
    const withPc2: Level = {
      ...ch2_01,
      network: {
        ...ch2_01.network,
        devices: [...ch2_01.network.devices, { id: 'pc2', kind: 'pc', interfaces: [{ id: 'eth0', ip: '192.168.1.20', mask: '255.255.255.0' }] }],
      },
      layout: { ...ch2_01.layout, pc2: { x: 80, y: 400 } },
    };
    expect(gatewayLinks(withPc2, typed(withPc2, ['192', '168', '1', '20']))).toEqual([{ from: 'pc1', to: 'pc2', state: 'notRouter' }]);
  });
});
