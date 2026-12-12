import { describe, it, expect } from 'vitest';
import { parseIPv4, formatIPv4, maskToPrefix, prefixToMask, inSubnet, isPrivate } from '../../src/sim/ip';

describe('parseIPv4', () => {
  it('parses a dotted quad to an unsigned 32-bit number', () => {
    expect(parseIPv4('192.168.1.10')).toBe(0xc0a8010a);
    expect(parseIPv4('255.255.255.255')).toBe(0xffffffff);
    expect(parseIPv4('0.0.0.0')).toBe(0);
  });
  it.each(['', '192.168.1.256', '1.2.3', ' 10.0.0.1', '10.0.0.01', 'a.b.c.d', '1.2.3.4.5', '-1.2.3.4'])(
    'rejects %j',
    (bad) => {
      expect(parseIPv4(bad)).toBeNull();
    },
  );
});

describe('formatIPv4', () => {
  it('formats a number as a dotted quad', () => {
    expect(formatIPv4(0xc0a8010a)).toBe('192.168.1.10');
    expect(formatIPv4(0xffffffff)).toBe('255.255.255.255');
  });
});

describe('masks', () => {
  it('converts contiguous masks to prefixes', () => {
    expect(maskToPrefix('255.255.255.0')).toBe(24);
    expect(maskToPrefix('255.255.255.128')).toBe(25);
    expect(maskToPrefix('255.255.255.255')).toBe(32);
    expect(maskToPrefix('0.0.0.0')).toBe(0);
  });
  it('rejects non-contiguous or invalid masks', () => {
    expect(maskToPrefix('255.0.255.0')).toBeNull();
    expect(maskToPrefix('255.255.255.256')).toBeNull();
    expect(maskToPrefix('')).toBeNull();
  });
  it('converts prefixes to masks', () => {
    expect(prefixToMask(16)).toBe('255.255.0.0');
    expect(prefixToMask(0)).toBe('0.0.0.0');
    expect(prefixToMask(32)).toBe('255.255.255.255');
  });
});

describe('inSubnet', () => {
  it('detects same and different subnets', () => {
    expect(inSubnet('192.168.1.20', '192.168.1.10', '255.255.255.0')).toBe(true);
    expect(inSubnet('192.168.2.20', '192.168.1.10', '255.255.255.0')).toBe(false);
    expect(inSubnet('192.168.2.20', '192.168.1.10', '255.255.0.0')).toBe(true);
  });
  it('returns false when any input is invalid', () => {
    expect(inSubnet('192.168.1.20', '192.168.1.10', '255.0.255.0')).toBe(false);
    expect(inSubnet('bad', '192.168.1.10', '255.255.255.0')).toBe(false);
  });
});

describe('isPrivate', () => {
  it('classifies RFC1918 ranges', () => {
    expect(isPrivate('10.1.2.3')).toBe(true);
    expect(isPrivate('172.20.0.1')).toBe(true);
    expect(isPrivate('172.32.0.1')).toBe(false);
    expect(isPrivate('192.168.0.1')).toBe(true);
    expect(isPrivate('203.0.113.5')).toBe(false);
    expect(isPrivate('bad')).toBe(false);
  });
});
