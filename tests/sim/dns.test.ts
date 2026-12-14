import { describe, it, expect } from 'vitest';
import { resolveName } from '../../src/sim/dns';
import { dnsNet } from '../helpers/dnsNet';

describe('resolveName', () => {
  it('looks a name up on the DNS server', () => {
    expect(resolveName(dnsNet(), 'pc1', 'shop.example')).toEqual({ ip: '198.51.100.80' });
  });
  it('fails with NO_DNS when no DNS server is set', () => {
    const r = resolveName(dnsNet(null), 'pc1', 'shop.example');
    expect(r).toMatchObject({ failure: { at: 'pc1', reason: 'NO_DNS', slot: { device: 'pc1', iface: 'eth0', field: 'dns' } } });
  });
  it('fails with DNS_UNREACHABLE when the DNS server cannot be reached', () => {
    const r = resolveName(dnsNet('198.51.100.99'), 'pc1', 'shop.example');
    expect(r).toMatchObject({ failure: { at: 'pc1', reason: 'DNS_UNREACHABLE', slot: { field: 'dns' } } });
  });
  it('fails with NOT_DNS_SERVER when the address answers but is not a DNS server', () => {
    // The shop is reached; it simply has no DNS service on port 53.
    const r = resolveName(dnsNet('198.51.100.80'), 'pc1', 'shop.example');
    expect(r).toMatchObject({ failure: { reason: 'NOT_DNS_SERVER', slot: { field: 'dns' } } });
  });
  it('fails with NAME_NOT_FOUND for an unknown name', () => {
    expect(resolveName(dnsNet(), 'pc1', 'none.example')).toMatchObject({ failure: { at: 'dns', reason: 'NAME_NOT_FOUND' } });
  });
});
