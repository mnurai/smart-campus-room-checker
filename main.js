import './style.css';
import { ROOMS, checkAvailability } from './rooms.js';
import { explainAvailability, toReasonCodes } from './explain.js';

function formatTime(min) {
  if (isNaN(min) || min < 0 || min > 1440) return '';
  const h = Math.floor(min / 60);
  const m = min % 60;
  const period = h < 12 || h === 24 ? 'AM' : 'PM';
  const displayH = h % 12 === 0 ? 12 : h % 12;
  return `${displayH}:${m.toString().padStart(2, '0')} ${period} (${min})`;
}

document.querySelector('#app').innerHTML = `
  <div class="container">
    <header>
      <h1>Smart Campus</h1>
      <p class="subtitle">Room Availability Checker</p>
      <p class="student-info">
        Nuray Mukhambet<br>
        24B031895<br>
        Thursday 13:00-16:00
      </p>
    </header>

    <section class="panel">
      <label class="field">
        <span>Current time (minutes after midnight, 0–1440)</span>
        <input id="current-time" type="number" min="0" max="1440" step="1" value="540" />
        <small class="hint" id="current-display">9:00 AM (540)</small>
      </label>

      <label class="field">
        <span>Start time (minutes after midnight, 0–1440)</span>
        <input id="start-time" type="number" min="0" max="1440" step="1" value="570" />
        <small class="hint" id="start-display">9:30 AM (570)</small>
      </label>

      <label class="field">
        <span>End time (minutes after midnight, 0–1440)</span>
        <input id="end-time" type="number" min="0" max="1440" step="1" value="630" />
        <small class="hint" id="end-display">10:30 AM (630)</small>
      </label>

      <div class="field">
        <span>Room</span>
        <div class="room-grid" id="room-grid"></div>
      </div>

      <button id="check-btn" type="button">Check Availability</button>
    </section>

    <section id="result" class="result" aria-live="polite"></section>

    <button id="explain-btn" type="button" hidden>Explain availability</button>
    <section id="explain-box" class="explain-box" aria-live="polite" hidden></section>
  </div>
`;

function parseTimeInput(id) {
  const el = document.getElementById(id);
  const raw = el.value.trim();
  if (raw === '') return NaN;
  const num = Number(raw);
  if (!Number.isInteger(num)) return NaN;
  return num;
}

function updateTimeDisplay(inputId, displayId) {
  const val = parseTimeInput(inputId);
  const display = document.getElementById(displayId);
  if (isNaN(val)) {
    display.textContent = 'Enter a whole number from 0 to 1440';
    display.classList.add('invalid');
  } else if (val < 0 || val > 1440) {
    display.textContent = `${val} is out of range (0–1440)`;
    display.classList.add('invalid');
  } else {
    display.textContent = formatTime(val);
    display.classList.remove('invalid');
  }
}

['current-time', 'start-time', 'end-time'].forEach((id) => {
  const displayMap = {
    'current-time': 'current-display',
    'start-time': 'start-display',
    'end-time': 'end-display',
  };
  document.getElementById(id).addEventListener('input', () => {
    updateTimeDisplay(id, displayMap[id]);
    markResultStale();
    hideExplain();
  });
});

function renderRooms() {
  const grid = document.getElementById('room-grid');
  grid.innerHTML = ROOMS.map((r) => {
    const badge = r.blocked
      ? '<span class="room-badge blocked">Blocked</span>'
      : '<span class="room-badge open">Open</span>';
    const bookings = r.bookings.length
      ? `<small class="room-bookings">Booked: ${r.bookings.map((b) => `${formatTime(b.start)}–${formatTime(b.end)}`).join(', ')}</small>`
      : '<small class="room-bookings">No bookings</small>';
    return `
      <button class="room-card ${r.blocked ? 'is-blocked' : ''}" data-room="${r.id}" type="button">
        <span class="room-name">${r.name}</span>
        ${badge}
        ${bookings}
      </button>
    `;
  }).join('');
  grid.querySelector('.room-card').classList.add('selected');
}

let selectedRoom = 'A';

function selectRoom(id) {
  selectedRoom = id;
  document.querySelectorAll('.room-card').forEach((card) => {
    card.classList.toggle('selected', card.dataset.room === id);
  });
}

function markResultStale() {
  const el = document.getElementById('result');
  if (!el.innerHTML.trim()) return;
  if (el.classList.contains('available') || el.classList.contains('unavailable')) {
    el.classList.add('stale');
    const note = el.querySelector('.stale-note');
    if (!note) {
      const noteEl = document.createElement('p');
      noteEl.className = 'stale-note';
      noteEl.textContent = 'Inputs changed — press Check Availability to refresh.';
      el.appendChild(noteEl);
    }
  }
}

document.getElementById('room-grid').addEventListener('click', (e) => {
  const card = e.target.closest('.room-card');
  if (card) {
    selectRoom(card.dataset.room);
    markResultStale();
    hideExplain();
  }
});

let lastCheck = null;

function hideExplain() {
  const btn = document.getElementById('explain-btn');
  const box = document.getElementById('explain-box');
  if (btn) btn.hidden = true;
  if (box) {
    box.hidden = true;
    box.innerHTML = '';
  }
}

document.getElementById('check-btn').addEventListener('click', () => {
  const current = parseTimeInput('current-time');
  const start = parseTimeInput('start-time');
  const end = parseTimeInput('end-time');
  const el = document.getElementById('result');

  hideExplain();

  if (isNaN(current) || isNaN(start) || isNaN(end)) {
    el.className = 'result unavailable';
    el.innerHTML = `
      <div class="result-head">
        <span class="dot unavailable"></span>
        <h2>Unavailable</h2>
      </div>
      <ul><li>Please enter whole numbers for current, start, and end times.</li></ul>
    `;
    lastCheck = null;
    return;
  }

  el.classList.remove('stale');

  const result = checkAvailability(selectedRoom, start, end, current);
  const roomName = ROOMS.find((r) => r.id === selectedRoom)?.name || '';

  if (result.available) {
    el.className = 'result available';
    el.innerHTML = `
      <div class="result-head">
        <span class="dot available"></span>
        <h2>Available</h2>
      </div>
      <p>${roomName} is free from ${formatTime(start)} to ${formatTime(end)}.</p>
    `;
  } else {
    el.className = 'result unavailable';
    el.innerHTML = `
      <div class="result-head">
        <span class="dot unavailable"></span>
        <h2>Unavailable</h2>
      </div>
      <ul>${result.errors.map((e) => `<li>${e}</li>`).join('')}</ul>
    `;
  }

  lastCheck = { roomLabel: roomName, start, end, result };
  document.getElementById('explain-btn').hidden = false;
});

document.getElementById('explain-btn').addEventListener('click', async () => {
  if (!lastCheck) return;
  const btn = document.getElementById('explain-btn');
  const box = document.getElementById('explain-box');
  btn.hidden = true;
  box.hidden = false;
  box.className = 'explain-box loading';
  box.innerHTML = '<p class="explain-label">Generating explanation…</p>';

  const { roomLabel, start, end, result } = lastCheck;
  const reasonCodes = toReasonCodes(result);
  const context = { roomLabel, start, end, available: result.available, reasonCodes };

  const res = await explainAvailability(context, result.errors);
  const label = res.source === 'ai'
    ? 'AI-generated explanation - the result above is the official decision.'
    : 'Fallback explanation - the result above is the official decision.';

  box.className = 'explain-box';
  box.innerHTML = `
    <p class="explain-label">${label}</p>
    <p class="explain-text"></p>
  `;
  box.querySelector('.explain-text').textContent = res.explanation;
});

renderRooms();
updateTimeDisplay('current-time', 'current-display');
updateTimeDisplay('start-time', 'start-display');
updateTimeDisplay('end-time', 'end-display');
