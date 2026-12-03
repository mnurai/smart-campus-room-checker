// Pure booking rules for the Smart Campus availability checker.
// No DOM, no fixture imports, no mutation: the room is passed in,
// and a new { available, errors } object is returned.

export const DAY_END_MINUTES = 1440;
export const MAX_DURATION_MINUTES = 120;

export function evaluateBooking(room, start, end, currentMinutes) {
  const errors = [];

  // AC1: 0 <= start < end <= 1440, and start strictly after current time
  if (start < 0 || end > DAY_END_MINUTES || start >= end) {
    errors.push('Start must be ≥ 0, end must be ≤ 1440, and start must be before end.');
  }
  if (start <= currentMinutes) {
    errors.push('Start time must be strictly after the current time.');
  }

  // AC2: reject durations greater than 120 minutes
  // Issue #1: tell the user the allowed range and what they actually requested.
  const duration = end - start;
  if (duration > MAX_DURATION_MINUTES) {
    errors.push(
      `Booking duration must be between 1 and ${MAX_DURATION_MINUTES} minutes; you requested ${duration} minutes.`
    );
  }

  if (!room) {
    errors.push('Selected room does not exist.');
    return { available: false, errors };
  }

  // AC3: reject blocked rooms
  if (room.blocked) {
    errors.push(`${room.name} is blocked and cannot be booked.`);
    return { available: false, errors };
  }

  // AC4: overlap check — start < existingEnd && end > existingStart; touching allowed
  const overlap = room.bookings.some((b) => start < b.end && end > b.start);
  if (overlap) {
    errors.push(`${room.name} already has a booking overlapping that time range.`);
  }

  // AC5: only report availability — never mutate booking data
  return { available: errors.length === 0, errors };
}
