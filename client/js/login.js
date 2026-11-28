// Log in page (login.html)
import { $, api, flash } from './api.js';
import { renderHeader } from './header.js';
import { handleForm } from './form.js';

renderHeader();

handleForm($('#login-form'), async (data) => {
  await api('POST', '/login', data);
  flash('You are logged in.');
  location.href = 'index.html';
});
