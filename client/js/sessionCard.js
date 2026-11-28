// Draws a list of sessions. Used by Find sessions and My sessions.
import { $, esc } from './api.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// '2026-12-01', '17:30' -> 'Tuesday, Dec 1 at 5:30 PM'
export function formatWhen(date, time) {
  const [y, m, d] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const day = DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  const clock = `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
  return `${day}, ${MONTHS[m - 1]} ${d} at ${clock}`;
}

export function sessionCard(s) {
  const left = s.capacity - s.rsvpCount;
  const spots = left <= 0 ? 'no spots left' : left === 1 ? '1 spot left' : `${left} spots left`;
  return `
    <li>
      <h3>${esc(s.course)}: ${esc(s.title)}</h3>
      <div>${esc(formatWhen(s.date, s.time))}</div>
      <div>Location: ${esc(s.location)}</div>
      <div class="${left <= 1 ? 'warn' : 'muted'}">${s.rsvpCount} of ${s.capacity} joined, ${spots}</div>
    </li>`;
}

// Fills the page's #count and #list, and shows #empty when there are no sessions.
export function renderList(sessions) {
  $('#count').textContent = sessions.length === 1 ? '1 session' : `${sessions.length} sessions`;
  $('#list').innerHTML = sessions.map(sessionCard).join('');
  $('#empty').hidden = sessions.length > 0;
}
