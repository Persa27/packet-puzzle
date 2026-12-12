import { describe, it, expect } from 'vitest';
import { applyAttempt, energyUsed, moveCount } from '../../src/levels/apply';
import { LevelSchema } from '../../src/levels/schema';
import { fixtureLevel } from './fixture';

const pc2 = { device: 'pc2', iface: 'eth0' } as const;

describe('applyAttempt', () => {
  it('applies ip and mask cards to slots', () => {
    const level = fixtureLevel();
    const net = applyAttempt(level, level.solution);
    expect(net.devices.find((d) => d.id === 'pc2')!.interfaces[0]).toMatchObject({ ip: '192.168.1.20', mask: '255.255.255.0' });
  });

  it('lets a later placement on the same slot win', () => {
    const net = applyAttempt(fixtureLevel(), {
      placements: [
        { card: 'ip-ng', slot: { ...pc2, field: 'ip' } },
        { card: 'ip-ok', slot: { ...pc2, field: 'ip' } },
      ],
      tools: [],
    });
    expect(net.devices.find((d) => d.id === 'pc2')!.interfaces[0]!.ip).toBe('192.168.1.20');
  });

  it('dhcp card sets dhcp: true', () => {
    const net = applyAttempt(fixtureLevel(), { placements: [{ card: 'dhcp-on', slot: { ...pc2, field: 'dhcp' } }], tools: [] });
    expect(net.devices.find((d) => d.id === 'pc2')!.interfaces[0]!.dhcp).toBe(true);
  });

  it.each([
    ['LOCKED_SLOT', { card: 'ip-ok', slot: { device: 'pc1', iface: 'eth0', field: 'ip' } }],
    ['KIND_MISMATCH', { card: 'mask24', slot: { ...pc2, field: 'ip' } }],
    ['UNKNOWN_CARD', { card: 'nope', slot: { ...pc2, field: 'ip' } }],
    ['UNKNOWN_SLOT', { card: 'ip-ok', slot: { device: 'ghost', iface: 'eth0', field: 'ip' } }],
  ] as const)('throws %s', (code, placement) => {
    expect(() => applyAttempt(fixtureLevel(), { placements: [placement], tools: [] })).toThrow(expect.objectContaining({ code }));
  });

  it('throws CARD_USED_TWICE', () => {
    const attempt = {
      placements: [
        { card: 'ip-ok', slot: { ...pc2, field: 'ip' as const } },
        { card: 'ip-ok', slot: { ...pc2, field: 'ip' as const } },
      ],
      tools: [],
    };
    expect(() => applyAttempt(fixtureLevel(), attempt)).toThrow(expect.objectContaining({ code: 'CARD_USED_TWICE' }));
  });

  it('throws UNKNOWN_TOOL', () => {
    expect(() => applyAttempt(fixtureLevel(), { placements: [], tools: [{ tool: 'nope', by: 'pc1' }] })).toThrow(
      expect.objectContaining({ code: 'UNKNOWN_TOOL' }),
    );
  });

  it('does not mutate the level network', () => {
    const level = fixtureLevel();
    const before = structuredClone(level.network);
    applyAttempt(level, level.solution);
    expect(level.network).toEqual(before);
  });
});

describe('energy and moves', () => {
  it('sums tool costs and counts moves', () => {
    const attempt = { placements: fixtureLevel().solution.placements, tools: [{ tool: 'scan', by: 'pc1' }] };
    expect(energyUsed(fixtureLevel(), attempt)).toBe(1);
    expect(moveCount(attempt)).toBe(3);
  });
});

describe('LevelSchema', () => {
  it('accepts the fixture', () => {
    expect(LevelSchema.safeParse(fixtureLevel()).success).toBe(true);
  });
  it('rejects fakeDhcp tool without pool', () => {
    const level = { ...fixtureLevel(), tools: [{ id: 'fd', tool: 'fakeDhcp', cost: 2 }] };
    expect(LevelSchema.safeParse(level).success).toBe(false);
  });
});
