# Project memory

## Product intent & audience

- Room booking/reservation system with availability checking and validation rules.
- Users select a room and propose a time range; the system validates against time, duration, room status, and overlap rules.

## Brand personality & voice

- Technical, precise, rule-oriented documentation style.
- Acceptance criteria referenced by label (AC1–AC4).

## Visual design & UX direction

- No UI/visual context inferred this turn; backend logic and API behavior only.

## Decisions, constraints & rationale

- Time is represented in minutes within a 24-hour day (0–1440).
- Max booking duration: 120 minutes.
- Overlap rule allows touching ranges (adjacent bookings permitted).
- Rooms have `id`, `name`, `blocked` flag, and a list of existing bookings with `start`/`end` minute values.
- Availability API returns `{ available: boolean, errors: string[] }`; multiple errors can accumulate before early returns.
- Validation order: time-range validity → future start → max duration → room exists → blocked → overlap.
- Early returns on "room not found" and "room blocked"; other rules accumulate errors.
- Key files: `rooms.js` (`checkAvailability(roomId, start, end, currentMinutes)`), `bookingRules.js` (`evaluateBooking`).

## Open questions & assumptions

- Assumes all bookings are within a single day (0–1440); multi-day support unknown.
- No UI rendering details inferred yet; interaction patterns and visual design TBD.
- Unknown whether `currentMinutes` is injected for testing or derived from a real clock.