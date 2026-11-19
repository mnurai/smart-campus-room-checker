# AGENTS.md

## Project
Smart Campus room availability checker (Vite + vanilla JS). Fictional data: Room A (open,
booked 600-660) and Room B (blocked). Times are minutes after midnight (0-1440); the current
time is a supplied input. The app only answers "is this slot available?".

## Structure
- bookingRules.js: pure rule evaluateBooking(room, start, end, currentMinutes) -> { available, errors }. No DOM, no fixture imports.
- fixtures.js: fictional ROOMS data. Read-only by contract.
- rooms.js: checkAvailability(roomId, ...) looks up the room and delegates to evaluateBooking. Signature must not change.
- main.js, style.css, index.html: UI. Do not redesign.
- rooms.test.js (T01-T21, Practice 08) and bookingRules.test.js (R01-R18): regression tests.

## Constraints
Preserve AC1-AC6; no backend, login, database or booking creation.
No secrets: never commit or reference API keys, tokens, or .env contents.
No external deployments: this app is never hosted or published anywhere; run it locally only.
- AC1 reject start >= end, out of 0-1440, and start <= current time
- AC2 reject duration > 120 minutes (exactly 120 allowed)
- AC3 reject a blocked room
- AC4 reject overlaps; allow bookings touching only at endpoints
- AC5 never mutate ROOMS or booking data
- AC6 keep clear feedback on desktop and mobile
Do not change fixture values, error messages or the UI.
An optional "Explain availability" button and explanation box may be added below the result; the deterministic checker remains authoritative.

## Engineering rules
Prefer pure functions and minimal changes; use at most 2 justified patterns.
Adapter only for two real inconsistent data shapes; Strategy only for two real policies.
No Singleton, Factory or class hierarchies without a concrete need.
Do not mutate booking fixtures; keep responsive UI feedback.

## Commands
- Install: npm install
- Tests: npx vitest run   (or npm test)  -> expected 39 passed
- Preview: npm run dev

## Verification
Run existing tests and add focused regression tests. Never delete or weaken assertions.
Report changed files, rationale and test evidence.
