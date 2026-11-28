// Draws a list of sessions with Join / Leave buttons, plus Edit / Delete for the organizer.
// Used by Find sessions and My sessions.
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

// joined: the logged-in user has an RSVP for this session
// isOrganizer: the logged-in user posted it, so they get Edit and Delete
export function sessionCard(s, joined, isOrganizer) {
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
  if (isOrganizer) {
    actions += `
      <a href="post.html?id=${s.id}" aria-label="Edit ${name}">Edit</a>
      <button type="button" class="btn danger" data-action="delete" data-id="${s.id}" aria-label="Delete ${name}">Delete</button>`;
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
// userId: the logged-in user's id (null when logged out), to show Edit / Delete on their own sessions.
export function renderList(sessions, joinedIds = [], userId = null) {
  $('#count').textContent = sessions.length === 1 ? '1 session' : `${sessions.length} sessions`;
  $('#list').innerHTML = sessions.map((s) => sessionCard(s, joinedIds.includes(s.id), s.organizerId === userId)).join('');
  $('#empty').hidden = sessions.length > 0;
}

// Makes the Join, Leave and Delete buttons in #list work. After each one, reload() redraws the list.
// user is null when nobody is logged in: Join then sends them to the log in page.
export function handleCardButtons(user, reload) {
  $('#list').addEventListener('click', async (e) => {
    const button = e.target.closest('button[data-action]');
    if (!button) return;
    if (!user) {
      flash('Log in to join a session.');
      location.href = 'login.html';
      return;
    }

    const { action, id } = button.dataset;
    if (action === 'delete') {
      const name = button.closest('li').querySelector('h3').textContent;
      if (!confirm(`Delete "${name}"? Everyone who joined loses their spot. This cannot be undone.`)) return;
    }

    button.disabled = true;
    try {
      if (action === 'join') {
        await api('POST', `/sessions/${id}/rsvp`);
        showNotice('You joined the session.');
      } else if (action === 'leave') {
        await api('DELETE', `/sessions/${id}/rsvp`);
        showNotice('You left the session.');
      } else {
        await api('DELETE', `/sessions/${id}`);
        showNotice('Session deleted.');
      }
    } catch (err) {
      showNotice(err.message, true); // e.g. 'Session full' if someone took the last spot first
    }
    await reload();
  });
}
