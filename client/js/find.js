// Find sessions page (index.html): lists sessions and filters them as you type.
import { $, api, showNotice } from './api.js';
import { renderHeader } from './header.js';
import { renderList } from './sessionCard.js';

const form = $('#filters');
let latestRequest = 0; // only the newest search may draw the list (typing sends many)

async function loadSessions() {
  const thisRequest = ++latestRequest;
  const filters = new URLSearchParams(new FormData(form));
  try {
    const sessions = await api('GET', '/sessions?' + filters);
    if (thisRequest === latestRequest) renderList(sessions);
  } catch (err) {
    showNotice(err.message, true);
  }
}

function clearFilters() {
  form.reset();
  loadSessions();
}

renderHeader('find');
form.addEventListener('submit', (e) => e.preventDefault());
form.addEventListener('input', loadSessions);
$('#clear').addEventListener('click', clearFilters);
$('#empty button').addEventListener('click', clearFilters);
loadSessions();
