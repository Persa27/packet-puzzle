import { describe, it, expect } from 'vitest';
import { isCleared } from '../../src/levels';
import { ch1_01 } from '../../src/levels/samples/ch1-01';

describe('ch1-01', () => {
  it('accepts /16 on pc2 as an alternative solution', () => {
    const attempt = {
      placements: [
        { card: 'ip-1-20', slot: { device: 'pc2', iface: 'eth0', field: 'ip' as const } },
        { card: 'mask-16', slot: { device: 'pc2', iface: 'eth0', field: 'mask' as const } },
      ],
      tools: [],
    };
    expect(isCleared(ch1_01, attempt)).toBe(true);
  });
});

describe('ch2-01 server', () => {
  it('has its settings locked', async () => {
    const { ch2_01 } = await import('../../src/levels/samples/ch2-01');
    const locked = ch2_01.lockedSlots.filter((l) => l.device === 'server').map((l) => l.field);
    expect(locked).toEqual(['ip', 'mask', 'gateway']);
  });
});
