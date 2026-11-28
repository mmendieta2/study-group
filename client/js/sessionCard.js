// Draws a list of sessions with Join / Leave buttons. Used by Find sessions and My sessions.
import { $, esc, api, flash, showNotice } from './api.js';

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

// joined is true when the logged-in user has an RSVP for this session
export function sessionCard(s, joined) {
  const left = s.capacity - s.rsvpCount;
  const spots = left <= 0 ? 'no spots left' : left === 1 ? '1 spot left' : `${left} spots left`;
  const name = esc(`${s.course}: ${s.title}`); // screen readers hear "Join CSC 481: Review", not just "Join"

  let actions;
  if (joined) {
    actions = `
      <span class="joined">Joined</span>
      <button type="button" class="btn" data-action="leave" data-id="${s.id}" aria-label="Leave ${name}">Leave</button>`;
  } else if (left > 0) {
    actions = `<button type="button" class="btn primary" data-action="join" data-id="${s.id}" aria-label="Join ${name}">Join</button>`;
  } else {
    actions = `<button type="button" class="btn" disabled>Full</button>`;
  }

  return `
    <li>
      <h3>${name}</h3>
      <div>${esc(formatWhen(s.date, s.time))}</div>
      <div>Location: ${esc(s.location)}</div>
      <div class="${left <= 1 ? 'warn' : 'muted'}">${s.rsvpCount} of ${s.capacity} joined, ${spots}</div>
      <div class="actions">${actions}</div>
    </li>`;
}

// Fills the page's #count and #list, and shows #empty when there are no sessions.
// joinedIds: ids of the sessions the logged-in user has an RSVP for.
export function renderList(sessions, joinedIds = []) {
  $('#count').textContent = sessions.length === 1 ? '1 session' : `${sessions.length} sessions`;
  $('#list').innerHTML = sessions.map((s) => sessionCard(s, joinedIds.includes(s.id))).join('');
  $('#empty').hidden = sessions.length > 0;
}

// Makes the Join and Leave buttons in #list work. After each one, reload() redraws the list.
// user is null when nobody is logged in: Join then sends them to the log in page.
export function handleRsvpButtons(user, reload) {
  $('#list').addEventListener('click', async (e) => {
    const button = e.target.closest('button[data-action]');
    if (!button) return;
    if (!user) {
      flash('Log in to join a session.');
      location.href = 'login.html';
      return;
    }

    const path = `/sessions/${button.dataset.id}/rsvp`;
    button.disabled = true;
    try {
      if (button.dataset.action === 'join') {
        await api('POST', path);
        showNotice('You joined the session.');
      } else {
        await api('DELETE', path);
        showNotice('You left the session.');
      }
    } catch (err) {
      showNotice(err.message, true); // e.g. 'Session full' if someone took the last spot first
    }
    await reload();
  });
}
