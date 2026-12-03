# Smart Campus — Room Availability Checker

KBTU · AI-Driven Software Engineering · Practice work #13 (Team Workflow and Collaboration)

A small Vite + vanilla JavaScript app that answers one question: **is this room free for this time slot?**
All data is fictional (`fixtures.js`): Room A is open with one booking 600–660 (10:00–11:00), Room B is blocked.
Times are minutes after midnight (0–1440); the current time is entered by the user.

## Acceptance criteria

- **AC1** start time is in the future (and 0 ≤ start < end ≤ 1440)
- **AC2** duration is > 0 and ≤ 120 minutes
- **AC3** overlapping bookings are unavailable (touching endpoints are allowed)
- **AC4** a blocked room is unavailable
- **AC5** the result is clear; bookings remain unchanged
- **AC6** invalid inputs show understandable feedback

## Requirements

- Node.js 18 or newer
- npm

## Setup

```bash
git clone https://github.com/mnurai/smart-campus-room-checker.git
cd smart-campus-room-checker
npm install
```

## Run the app

```bash
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173).

## Run the tests

```bash
npm test
```

Tests use Vitest:

| File | What it covers |
|---|---|
| `rooms.test.js` | `checkAvailability` end-to-end cases T01–T21 |
| `bookingRules.test.js` | pure rule `evaluateBooking` cases R01–R18 |
| `explain.test.js` | optional "Explain availability" feature |

## Project structure

| File | Role |
|---|---|
| `bookingRules.js` | pure validation rule, returns `{ available, errors }` |
| `rooms.js` | looks up a room and calls the rule |
| `fixtures.js` | fictional, read-only room data |
| `explain.js` | narrates an already computed result |
| `main.js`, `index.html`, `style.css` | UI |

## Workflow

- Every change starts with an issue.
- Work happens on a feature branch (for example `fix/duration-feedback`), never directly on `main`.
- Changes reach `main` only through a pull request with a teammate's approval and passing tests.
- No secrets, `.env` files or real personal data are committed.
