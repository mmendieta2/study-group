// My sessions page (mine.html): the sessions the logged-in user has joined.
import { api, flash, showNotice } from './api.js';
import { renderHeader } from './header.js';
import { renderList, handleCardButtons } from './sessionCard.js';

const user = await renderHeader('mine');

async function loadSessions() {
  try {
    const sessions = await api('GET', '/my-sessions');
    renderList(sessions, sessions.map((s) => s.id), user.id);
  } catch (err) {
    showNotice(err.message, true);
  }
}

if (user) {
  handleCardButtons(user, loadSessions);
  loadSessions();
} else {
  flash('Log in to see your sessions.');
  location.replace('login.html'); // replace, so Back does not return to this empty page
}
