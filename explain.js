// Optional "Explain availability" feature for the Smart Campus checker.
// Pure functions only: no DOM, no mutation, no network. The deterministic
// checker (bookingRules.js / rooms.js) remains authoritative; this module
// only narrates a result that was already computed.

import { MAX_DURATION_MINUTES } from './bookingRules.js';

export const KNOWN_REASON_CODES = [
  'AVAILABLE',
  'INVALID_RANGE',
  'PAST_START',
  'TOO_LONG',
  'ROOM_NOT_FOUND',
  'ROOM_BLOCKED',
  'OVERLAP',
];

const MESSAGE_TO_CODE = [
  ['Start must be ≥ 0, end must be ≤ 1440, and start must be before end.', 'INVALID_RANGE'],
  ['Start time must be strictly after the current time.', 'PAST_START'],
  ['Booking duration must not exceed 120 minutes.', 'TOO_LONG'],
  ['Selected room does not exist.', 'ROOM_NOT_FOUND'],
];

// Templated messages use `${room.name}` as a prefix; match by suffix.
// Issue #1: the duration message now includes the requested minutes; match by prefix.
const PREFIX_TO_CODE = [
  [`Booking duration must be between 1 and ${MAX_DURATION_MINUTES} minutes;`, 'TOO_LONG'],
];

const SUFFIX_TO_CODE = [
  [' is blocked and cannot be booked.', 'ROOM_BLOCKED'],
  [' already has a booking overlapping that time range.', 'OVERLAP'],
];

// Map a checker result { available, errors } to reason codes by exact message.
// AVAILABLE when there are no errors; UNKNOWN for any unmatched message.
export function toReasonCodes(result) {
  if (!result || !Array.isArray(result.errors)) return ['UNKNOWN'];
  if (result.errors.length === 0) return ['AVAILABLE'];

  const codes = result.errors.map((message) => {
    if (typeof message !== 'string') return 'UNKNOWN';
    const exact = MESSAGE_TO_CODE.find(([msg]) => message === msg);
    if (exact) return exact[1];
    const prefix = PREFIX_TO_CODE.find(([pre]) => message.startsWith(pre));
    if (prefix) return prefix[1];
    const suffix = SUFFIX_TO_CODE.find(([suf]) => message.endsWith(suf));
    if (suffix) return suffix[1];
    return 'UNKNOWN';
  });
  return codes;
}

const ROOM_LABEL_RE = /^[A-Za-z0-9 ]+$/;

// Validate the context handed to the explainer. Returns an array of error
// strings (empty when valid). Kept explicit so callers can surface failures.
export function validateExplainInput(context) {
  const errs = [];
  if (!context || typeof context !== 'object') {
    return ['Context must be an object.'];
  }
  const { roomLabel, start, end, available, reasonCodes } = context;

  if (typeof roomLabel !== 'string' || roomLabel.length < 1 || roomLabel.length > 30) {
    errs.push('roomLabel must be 1-30 characters.');
  } else if (!ROOM_LABEL_RE.test(roomLabel)) {
    errs.push('roomLabel may contain only letters, digits and spaces.');
  }

  if (!Number.isInteger(start) || start < 0 || start > 1440) {
    errs.push('start must be an integer between 0 and 1440.');
  }
  if (!Number.isInteger(end) || end < 0 || end > 1440) {
    errs.push('end must be an integer between 0 and 1440.');
  }
  if (typeof available !== 'boolean') {
    errs.push('available must be a boolean.');
  }

  if (!Array.isArray(reasonCodes) || reasonCodes.length === 0) {
    errs.push('reasonCodes must be a non-empty array.');
  } else {
    for (const code of reasonCodes) {
      if (!KNOWN_REASON_CODES.includes(code)) {
        errs.push(`Unknown reason code: ${code}.`);
        break;
      }
    }
  }

  return errs;
}

// Format a minute-of-day value as h:mm AM/PM (matches the UI's formatTime).
function formatClock(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  const period = h < 12 || h === 24 ? 'AM' : 'PM';
  const displayH = h % 12 === 0 ? 12 : h % 12;
  return `${displayH}:${m.toString().padStart(2, '0')} ${period}`;
}

const CODE_TEMPLATES = {
  AVAILABLE: (c) =>
    `${c.roomLabel} is available from ${formatClock(c.start)} to ${formatClock(c.end)}.`,
  INVALID_RANGE: () =>
    `The requested start and end times are not a valid range within the 0-1440 day.`,
  PAST_START: () =>
    `The requested start time is not strictly after the current time.`,
  TOO_LONG: () =>
    `The requested booking duration exceeds the 120-minute maximum.`,
  ROOM_NOT_FOUND: () =>
    `The selected room does not exist, so availability cannot be determined.`,
  ROOM_BLOCKED: (c) =>
    `${c.roomLabel} is blocked and cannot be booked.`,
  OVERLAP: (c) =>
    `${c.roomLabel} already has a booking overlapping the requested time range.`,
};

// Phrase fragments for combining multiple reason codes into one sentence.
const CODE_FRAGMENTS = {
  INVALID_RANGE: 'the requested start and end times are not a valid range within the 0-1440 day',
  PAST_START: 'the requested start time is not strictly after the current time',
  TOO_LONG: 'the requested booking duration exceeds the 120-minute maximum',
  ROOM_NOT_FOUND: 'the selected room does not exist',
  ROOM_BLOCKED: 'the room is blocked and cannot be booked',
  OVERLAP: 'the room already has a booking overlapping the requested time range',
};

function joinFragments(fragments) {
  if (fragments.length === 1) return fragments[0];
  if (fragments.length === 2) return `${fragments[0]} and ${fragments[1]}`;
  const head = fragments.slice(0, -1).join(', ');
  return `${head}, and ${fragments[fragments.length - 1]}`;
}

// MOCK LLM adapter: deterministic templates, no external calls. Returns
// { explanation } using only the supplied facts. When the result is
// unavailable and there are several reason codes, every code is mentioned in
// a single sentence; single-code outputs are unchanged.
export function mockLlmAdapter(context) {
  if (!context.available && context.reasonCodes.length > 1) {
    const fragments = context.reasonCodes
      .map((code) => CODE_FRAGMENTS[code])
      .filter((f) => typeof f === 'string');
    if (fragments.length === context.reasonCodes.length) {
      const explanation = `${context.roomLabel} is not available because ${joinFragments(fragments)}.`;
      return { explanation };
    }
  }
  const primary = context.reasonCodes[0];
  const template = CODE_TEMPLATES[primary] || CODE_TEMPLATES.ROOM_NOT_FOUND;
  const explanation = template(context);
  return { explanation };
}

// Validate an adapter's output against the same facts. Returns an array of
// error strings (empty when valid).
export function validateExplanation(output, context) {
  const errs = [];
  if (!output || typeof output.explanation !== 'string') {
    return ['Adapter output must be { explanation: string }.'];
  }
  const text = output.explanation;

  if (text.length < 1 || text.length > 300) {
    errs.push('explanation must be 1-300 characters.');
  }
  if (/[<>]/.test(text)) {
    errs.push('explanation must not contain HTML or angle brackets.');
  }

  const sentences = text.split(/(?<=[.!?])\s+/).filter((s) => s.trim().length > 0);
  if (sentences.length > 2) {
    errs.push('explanation must be at most 2 sentences.');
  }

  const saysAvailable = /\bavailable\b/i.test(text) && !/\bnot available\b/i.test(text) && !/\bunavailable\b/i.test(text);
  const saysUnavailable = /\bunavailable\b/i.test(text) || /\bnot available\b/i.test(text) || /\bcannot be booked\b/i.test(text) || /\bblocked\b/i.test(text);

  if (context.available && saysUnavailable) {
    errs.push('explanation contradicts the available result.');
  }
  if (!context.available && saysAvailable && !saysUnavailable) {
    errs.push('explanation contradicts the unavailable result.');
  }

  return errs;
}

// Deterministic fallback used when the adapter is unavailable or invalid.
export function fallbackExplanation(context, errors) {
  if (context.available) {
    return `${context.roomLabel} is available from ${formatClock(context.start)} to ${formatClock(context.end)}.`;
  }
  return (errors || []).join(' ');
}

// Public entry point. validate input -> call adapter with timeout -> validate
// output. Any failure path returns the fallback with source: 'fallback'.
export async function explainAvailability(context, errors, options = {}) {
  const adapter = options.adapter || mockLlmAdapter;
  const timeoutMs = typeof options.timeoutMs === 'number' ? options.timeoutMs : 5000;

  const inputErrors = validateExplainInput(context);
  if (inputErrors.length > 0) {
    return { explanation: fallbackExplanation(context, errors), source: 'fallback' };
  }
  if (context.reasonCodes.includes('UNKNOWN')) {
    return { explanation: fallbackExplanation(context, errors), source: 'fallback' };
  }

  let output;
  try {
    output = await Promise.race([
      Promise.resolve(adapter(context)),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Adapter timeout')), timeoutMs),
      ),
    ]);
  } catch (_e) {
    return { explanation: fallbackExplanation(context, errors), source: 'fallback' };
  }

  const outputErrors = validateExplanation(output, context);
  if (outputErrors.length > 0) {
    return { explanation: fallbackExplanation(context, errors), source: 'fallback' };
  }

  return { explanation: output.explanation, source: 'ai' };
}
