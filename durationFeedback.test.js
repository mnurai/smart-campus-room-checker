import { describe, expect, it } from 'vitest';
import { checkAvailability, ROOMS } from './rooms.js';
import { toReasonCodes } from './explain.js';

// Issue #2: regression tests for the 121-minute validation feedback (Issue #1).
// Fictional data only (fixtures.js). NOW = 9:00 AM.
const NOW = 540;
const DURATION_121_MSG =
  'Booking duration must be between 1 and 120 minutes; you requested 121 minutes.';

describe('Duration feedback regression (Issues #1 and #2)', () => {
  it('D01 AC2/AC6 rejects 121 minutes with a message naming the limit and the requested duration', () => {
    const r = checkAvailability('A', 720, 841, NOW);
    expect(r.available).toBe(false);
    expect(r.errors).toEqual([DURATION_121_MSG]);
  });

  it('D02 AC2 accepts exactly 120 minutes with no errors', () => {
    const r = checkAvailability('A', 720, 840, NOW);
    expect(r).toEqual({ available: true, errors: [] });
  });

  it('D03 AC2/AC6 rejects a 0-minute booking with understandable feedback', () => {
    const r = checkAvailability('A', 720, 720, NOW);
    expect(r.available).toBe(false);
    expect(r.errors.length).toBeGreaterThan(0);
    r.errors.forEach((m) => expect(m).toMatch(/\S.*\.$/));
  });

  it('D04 AC3 still rejects an overlap with the 600-660 booking', () => {
    expect(checkAvailability('A', 630, 690, NOW).available).toBe(false);
  });

  it('D05 AC4 still rejects the blocked room', () => {
    expect(checkAvailability('B', 660, 720, NOW).available).toBe(false);
  });

  it('D06 AC3 still accepts adjacent intervals (570-600 and 660-720)', () => {
    expect(checkAvailability('A', 570, 600, NOW).available).toBe(true);
    expect(checkAvailability('A', 660, 720, NOW).available).toBe(true);
  });

  it('D07 AC5 leaves fixture bookings unchanged after 0, 120 and 121-minute checks', () => {
    const before = structuredClone(ROOMS);
    checkAvailability('A', 720, 720, NOW);
    checkAvailability('A', 720, 840, NOW);
    checkAvailability('A', 720, 841, NOW);
    expect(ROOMS).toEqual(before);
  });

  it('D08 Explain feature still maps the new duration message to TOO_LONG', () => {
    expect(toReasonCodes({ available: false, errors: [DURATION_121_MSG] })).toEqual(['TOO_LONG']);
  });
});
