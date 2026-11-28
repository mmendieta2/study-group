// Find sessions page (index.html): lists sessions and filters them as you type.
import { $, api, showNotice } from './api.js';
import { renderHeader } from './header.js';
import { renderList, handleCardButtons } from './sessionCard.js';

const form = $('#filters');
let latestRequest = 0; // only the newest search may draw the list (typing sends many)

const user = await renderHeader('find');

async function loadSessions() {
  const thisRequest = ++latestRequest;
  const filters = new URLSearchParams(new FormData(form));
  try {
    const [sessions, mine] = await Promise.all([
      api('GET', '/sessions?' + filters),
      user ? api('GET', '/my-sessions') : [], // to know which cards say "Joined"
    ]);
    if (thisRequest === latestRequest) renderList(sessions, mine.map((s) => s.id), user?.id);
  } catch (err) {
    showNotice(err.message, true);
  }
}

function clearFilters() {
  form.reset();
  loadSessions();
}

form.addEventListener('submit', (e) => e.preventDefault());
form.addEventListener('input', loadSessions);
$('#clear').addEventListener('click', clearFilters);
$('#empty button').addEventListener('click', clearFilters);
handleCardButtons(user, loadSessions);
loadSessions();
