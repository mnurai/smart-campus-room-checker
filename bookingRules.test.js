import { describe, expect, it } from 'vitest';
import { evaluateBooking, MAX_DURATION_MINUTES, DAY_END_MINUTES } from './bookingRules.js';
import { ROOMS } from './fixtures.js';

// Local, deeply frozen fixtures: any attempt to mutate them throws (AC5),
// and these tests never touch the shared ROOMS array.
function deepFreeze(value) {
  Object.values(value).forEach((v) => {
    if (v && typeof v === 'object') deepFreeze(v);
  });
  return Object.freeze(value);
}

const OPEN_ROOM = deepFreeze({
  id: 'A',
  name: 'Room A',
  blocked: false,
  bookings: [{ start: 600, end: 660 }],
});
const BLOCKED_ROOM = deepFreeze({ id: 'B', name: 'Room B', blocked: true, bookings: [] });
const NOW = 540;

const accepted = (r) => {
  expect(r.available).toBe(true);
  expect(r.errors).toEqual([]);
};
const rejected = (r) => {
  expect(r.available).toBe(false);
  expect(r.errors.length).toBeGreaterThan(0);
};

describe('evaluateBooking (pure rule, Practice 09)', () => {
  it('R01 AC1 rejects a past start time (500 < now 540)', () => {
    rejected(evaluateBooking(OPEN_ROOM, 500, 560, NOW));
  });

  it('R02 AC1 rejects a reversed interval (750 -> 720)', () => {
    rejected(evaluateBooking(OPEN_ROOM, 750, 720, NOW));
  });

  it('R03 AC2 rejects a 121-minute booking', () => {
    const r = evaluateBooking(OPEN_ROOM, 720, 841, NOW);
    rejected(r);
    expect(r.errors).toContain('Booking duration must be between 1 and 120 minutes; you requested 121 minutes.');
  });

  it('R04 AC2 accepts exactly MAX_DURATION_MINUTES', () => {
    expect(MAX_DURATION_MINUTES).toBe(120);
    accepted(evaluateBooking(OPEN_ROOM, 720, 720 + MAX_DURATION_MINUTES, NOW));
  });

  it('R05 AC3 rejects a blocked room', () => {
    const r = evaluateBooking(BLOCKED_ROOM, 660, 720, NOW);
    rejected(r);
    expect(r.errors).toContain('Room B is blocked and cannot be booked.');
  });

  it('R06 AC4 rejects an overlap with the 600-660 booking', () => {
    rejected(evaluateBooking(OPEN_ROOM, 630, 690, NOW));
  });

  it('R07 AC4 accepts intervals touching only at endpoints (570-600 and 660-720)', () => {
    accepted(evaluateBooking(OPEN_ROOM, 570, 600, NOW));
    accepted(evaluateBooking(OPEN_ROOM, 660, 720, NOW));
  });

  it('R08 AC5 does not mutate the room (frozen fixture, deep-equal before/after)', () => {
    const before = structuredClone(OPEN_ROOM);
    evaluateBooking(OPEN_ROOM, 660, 720, NOW); // accepted path
    evaluateBooking(OPEN_ROOM, 630, 690, NOW); // rejected path
    expect(OPEN_ROOM).toEqual(before);
  });

  it('R09 rejects an unknown room explicitly', () => {
    const r = evaluateBooking(undefined, 660, 720, NOW);
    rejected(r);
    expect(r.errors).toContain('Selected room does not exist.');
  });

  it('R10 AC1 accepts a booking ending exactly at DAY_END_MINUTES', () => {
    accepted(evaluateBooking(OPEN_ROOM, DAY_END_MINUTES - 60, DAY_END_MINUTES, NOW));
  });

  it('R11 AC1 rejects a start equal to the current time with the strictly-after message', () => {
    const r = evaluateBooking(OPEN_ROOM, NOW, NOW + 30, NOW);
    rejected(r);
    expect(r.errors).toEqual(['Start time must be strictly after the current time.']);
  });

  it('R12 AC1 reports the current-time message for a past start (500 < 540)', () => {
    const r = evaluateBooking(OPEN_ROOM, 500, 560, NOW);
    rejected(r);
    expect(r.errors).toEqual(['Start time must be strictly after the current time.']);
  });

  it('R13 AC1 reports only the interval-order message for a reversed interval (750 -> 720)', () => {
    const r = evaluateBooking(OPEN_ROOM, 750, 720, NOW);
    rejected(r);
    expect(r.errors).toEqual([
      'Start must be ≥ 0, end must be ≤ 1440, and start must be before end.',
    ]);
  });

  it('R14 AC2 reports only the duration message for a 121-minute booking', () => {
    const r = evaluateBooking(OPEN_ROOM, 720, 841, NOW);
    expect(r.errors).toEqual(['Booking duration must be between 1 and 120 minutes; you requested 121 minutes.']);
  });

  it('R15 AC3 reports only the blocked message for a blocked room', () => {
    const r = evaluateBooking(BLOCKED_ROOM, 660, 720, NOW);
    expect(r.errors).toEqual(['Room B is blocked and cannot be booked.']);
  });

  it('R16 AC4 reports only the overlap message, naming the room, for an overlap (630-690)', () => {
    const r = evaluateBooking(OPEN_ROOM, 630, 690, NOW);
    rejected(r);
    expect(r.errors).toEqual(['Room A already has a booking overlapping that time range.']);
  });

  it('R17 AC5 leaves the shared fixture ROOMS unchanged after accepted and rejected checks', () => {
    const before = structuredClone(ROOMS);
    ROOMS.forEach((room) => {
      evaluateBooking(room, 660, 720, NOW);
      evaluateBooking(room, 630, 690, NOW);
    });
    expect(ROOMS).toEqual(before);
  });

  it('R18 AC6 gives a non-blank, sentence-ending message for every rejection path', () => {
    const rejections = [
      evaluateBooking(OPEN_ROOM, 500, 560, NOW),
      evaluateBooking(OPEN_ROOM, 750, 720, NOW),
      evaluateBooking(OPEN_ROOM, 720, 841, NOW),
      evaluateBooking(BLOCKED_ROOM, 660, 720, NOW),
      evaluateBooking(OPEN_ROOM, 630, 690, NOW),
      evaluateBooking(undefined, 660, 720, NOW),
    ];
    rejections.forEach((r) => {
      rejected(r);
      r.errors.forEach((message) => expect(message).toMatch(/\S.*\.$/));
    });
  });
});
