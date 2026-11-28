// Post a session page (post.html). The server checks every field and sends back
// messages like 'Title is required', which form.js shows under that field.
import { $, api, flash } from './api.js';
import { renderHeader } from './header.js';
import { handleForm } from './form.js';

const user = await renderHeader('post');

if (user) {
  handleForm($('#post-form'), async (data) => {
    await api('POST', '/sessions', data);
    flash('Session posted.');
    location.href = 'index.html';
  });
} else {
  flash('Log in to post a session.');
  location.replace('login.html'); // replace, so Back does not return to this page
}
