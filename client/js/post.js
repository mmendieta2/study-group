// Post a session page (post.html). The server checks every field and sends back
// messages like 'Title is required', which form.js shows under that field.
// post.html?id=5 edits session 5 instead (only its organizer gets the Edit link).
import { $, api, flash } from './api.js';
import { renderHeader } from './header.js';
import { handleForm } from './form.js';

const form = $('#post-form');
const editId = new URLSearchParams(location.search).get('id');
const user = await renderHeader(editId ? null : 'post');

// Fills the form with the session's current values. Returns false (and leaves) if it can't be edited.
async function startEditing() {
  // shortcut: loads every session to find one; add GET /api/sessions/:id if the list gets big
  const session = (await api('GET', '/sessions')).find((s) => String(s.id) === editId);
  if (!session || session.organizerId !== user.id) {
    flash('You can only edit sessions you posted.');
    location.replace('index.html');
    return false;
  }

  for (const name of ['course', 'title', 'date', 'time', 'location', 'capacity']) {
    form.elements[name].value = session[name];
  }
  document.title = 'Edit session - Study Group Finder';
  $('#heading').textContent = 'Edit session';
  form.querySelector('button[type="submit"]').textContent = 'Save changes';
  return true;
}

if (!user) {
  flash('Log in to post a session.');
  location.replace('login.html'); // replace, so Back does not return to this page
} else if (!editId || await startEditing()) {
  handleForm(form, async (data) => {
    if (editId) {
      await api('PUT', `/sessions/${editId}`, data);
      flash('Session updated.');
    } else {
      await api('POST', '/sessions', data);
      flash('Session posted.');
    }
    location.href = 'index.html';
  });
}
