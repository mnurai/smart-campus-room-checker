import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ROOMS, checkAvailability } from './rooms.js';

const DEFAULT_ROOMS = [
  {
    id: 'A',
    name: 'Room A',
    blocked: false,
    bookings: [{ start: 600, end: 660 }],
  },
  {
    id: 'B',
    name: 'Room B',
    blocked: true,
    bookings: [],
  },
];

const NOW = 540;

let originalRooms;
let expectedRoomsAfterTest;

function snapshotRooms() {
  return structuredClone(ROOMS);
}

function replaceRooms(rooms) {
  ROOMS.splice(0, ROOMS.length, ...structuredClone(rooms));
}

function roomA() {
  return ROOMS.find((room) => room.id === 'A');
}

function expectAccepted(result) {
  expect(result.available).toBe(true);
  expect(result.errors).toEqual([]);
}

function expectRejected(result) {
  expect(result.available).toBe(false);
  expect(result.errors.length).toBeGreaterThan(0);
  expect(result.errors.every((error) => error.length > 0)).toBe(true);
}

beforeEach(() => {
  originalRooms = snapshotRooms();
  replaceRooms(DEFAULT_ROOMS);
  expectedRoomsAfterTest = snapshotRooms();
});

afterEach(() => {
  try {
    expect(snapshotRooms()).toEqual(expectedRoomsAfterTest);
  } finally {
    replaceRooms(originalRooms);
  }
});

describe('checkAvailability', () => {
  it('T01 AC4 accepts a booking touching the existing booking end', () => {
    const result = checkAvailability('A', 660, 720, NOW);

    expectAccepted(result);
  });

  it('T02 AC1 rejects a booking starting exactly at the supplied current time', () => {
    const result = checkAvailability('A', 540, 570, NOW);

    expectRejected(result);
  });

  it('T03 AC1 rejects equal start and end times', () => {
    const result = checkAvailability('A', 720, 720, NOW);

    expectRejected(result);
  });

  it('T04 AC1 rejects a start time after the end time', () => {
    const result = checkAvailability('A', 750, 720, NOW);

    expectRejected(result);
  });

  it('T05 AC1 rejects an end time above 1440', () => {
    const result = checkAvailability('A', 1380, 1441, NOW);

    expectRejected(result);
  });

  it('T06 AC2 accepts a booking lasting exactly 120 minutes', () => {
    const result = checkAvailability('A', 720, 840, NOW);

    expectAccepted(result);
  });

  it('T07 AC2 rejects a booking lasting 121 minutes', () => {
    const result = checkAvailability('A', 720, 841, NOW);

    expectRejected(result);
  });

  it('T08 AC4 accepts a booking touching the existing booking start', () => {
    const result = checkAvailability('A', 570, 600, NOW);

    expectAccepted(result);
  });

  it('T09 AC4 rejects a booking overlapping the existing booking end', () => {
    const result = checkAvailability('A', 630, 690, NOW);

    expectRejected(result);
  });

  it('T10 AC4 rejects a booking spanning the existing booking', () => {
    const result = checkAvailability('A', 570, 690, NOW);

    expectRejected(result);
  });

  it('T11 AC4 rejects a booking contained within the existing booking', () => {
    const result = checkAvailability('A', 615, 645, NOW);

    expectRejected(result);
  });

  it('T12 AC4 rejects a booking matching the existing booking exactly', () => {
    const result = checkAvailability('A', 600, 660, NOW);

    expectRejected(result);
  });

  it('T13 AC3 rejects a booking in a blocked room', () => {
    roomA().blocked = true;
    expectedRoomsAfterTest = snapshotRooms();

    const result = checkAvailability('A', 660, 720, NOW);

    expectRejected(result);
  });

  it('T14 AC4 accepts an overlapping interval when the room has no bookings', () => {
    roomA().bookings = [];
    expectedRoomsAfterTest = snapshotRooms();

    const result = checkAvailability('A', 630, 690, NOW);

    expectAccepted(result);
  });

  it('T15 AC5 preserves all room booking data after each availability check', () => {
    const beforeAcceptedCheck = snapshotRooms();
    const acceptedResult = checkAvailability('A', 660, 720, NOW);

    expectAccepted(acceptedResult);
    expect(snapshotRooms()).toEqual(beforeAcceptedCheck);

    const beforeRejectedCheck = snapshotRooms();
    const rejectedResult = checkAvailability('A', 630, 690, NOW);

    expectRejected(rejectedResult);
    expect(snapshotRooms()).toEqual(beforeRejectedCheck);
  });

  it('T16 AC1 rejects a booking that starts before the supplied current time', () => {
    const result = checkAvailability('A', 539, 560, NOW);

    expectRejected(result);
  });

  it('T17 AC4 rejects an interval overlapping one of multiple existing bookings', () => {
    roomA().bookings = [
      { start: 600, end: 660 },
      { start: 750, end: 810 },
    ];
    expectedRoomsAfterTest = snapshotRooms();

    const result = checkAvailability('A', 720, 780, NOW);

    expectRejected(result);
  });

  it('T18 AC1 accepts a booking ending exactly at 1440', () => {
    const result = checkAvailability('A', 1380, 1440, NOW);

    expectAccepted(result);
  });

  it('T19 AC1 rejects a negative start time with an isolated synthetic current time', () => {
    roomA().bookings = [];
    expectedRoomsAfterTest = snapshotRooms();

    const result = checkAvailability('A', -1, 30, -2);

    expectRejected(result);
  });

  it('T20 AC4 accepts a booking touching existing bookings on both sides', () => {
    roomA().bookings = [
      { start: 600, end: 660 },
      { start: 720, end: 780 },
    ];
    expectedRoomsAfterTest = snapshotRooms();

    const result = checkAvailability('A', 660, 720, NOW);

    expectAccepted(result);
  });

  it('T21 AC5 repeated checks of the same free slot stay Available and add no bookings', () => {
    const before = snapshotRooms();

    expectAccepted(checkAvailability('A', 720, 780, NOW));
    expectAccepted(checkAvailability('A', 720, 780, NOW));

    expect(roomA().bookings).toEqual([{ start: 600, end: 660 }]);
    expect(snapshotRooms()).toEqual(before);
  });
});