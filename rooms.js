import { ROOMS } from './fixtures.js';
import { evaluateBooking } from './bookingRules.js';

// Public entry point used by main.js and rooms.test.js (signature unchanged).
// Looks up the room by id, then delegates to the pure rule.
export function checkAvailability(roomId, start, end, currentMinutes) {
  const room = ROOMS.find((r) => r.id === roomId);
  return evaluateBooking(room, start, end, currentMinutes);
}

export { ROOMS };