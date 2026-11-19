// Fictional Smart Campus data (one open room, one blocked room).
// Read-only by contract: availability checks must never change it (AC5).
export const ROOMS = [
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
