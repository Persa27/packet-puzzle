import { describe, it, expect } from 'vitest';
import { bubbleKey, deviceKey, parseDropKey, slotKey } from '../../src/ui/dnd';

describe('drop keys', () => {
  it('round-trips slots and devices', () => {
    const slot = { device: 'pc2', iface: 'eth0', field: 'ip' } as const;
    expect(parseDropKey(slotKey(slot))).toEqual({ slot });
    expect(parseDropKey(deviceKey('pc1'))).toEqual({ device: 'pc1' });
    expect(parseDropKey(bubbleKey(slot))).toEqual({ slot });
    expect(bubbleKey(slot)).not.toBe(slotKey(slot));
  });
  it('rejects anything else', () => {
    expect(parseDropKey('slot:pc1')).toBeNull();
    expect(parseDropKey('card:ip-1-20')).toBeNull();
  });
});
