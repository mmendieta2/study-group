// Create account page (signup.html). The server logs the new user in right away.
import { $, api, flash } from './api.js';
import { renderHeader } from './header.js';
import { handleForm } from './form.js';

renderHeader();

handleForm($('#signup-form'), async (data) => {
  await api('POST', '/register', data);
  flash('Account created.');
  location.href = 'index.html';
});
