import { describe, it, expect } from 'vitest';
import { expectedPerHour, minSnapshots, CADENCE } from '../src/lib/cadence.js';

describe('cadence (server)', () => {
  const cut = CADENCE[CADENCE.length - 1].from;
  it('12 sejam sebelum tarikh tukar, 4 sejam pada dan selepasnya', () => {
    expect(expectedPerHour('2026-11-20T10:00')).toBe(12);
    expect(expectedPerHour('2026-12-02T11:00')).toBe(12);
    expect(expectedPerHour(cut)).toBe(4);
    expect(expectedPerHour('2027-01-01T00:00')).toBe(4);
  });
  it('minSnapshots = separuh jangkaan (dibundarkan ke atas)', () => {
    expect(minSnapshots('2026-11-20T10:00')).toBe(6);
    expect(minSnapshots('2026-12-03T10:00')).toBe(2);
  });
});
