// Draws the header shared by every page into <header id="site-header">.
import { $, esc, api, flash, showFlash } from './api.js';

const LINKS = [
  { page: 'find', href: 'index.html', text: 'Find sessions' },
  { page: 'post', href: 'post.html', text: 'Post a session' },
  { page: 'mine', href: 'mine.html', text: 'My sessions' },
];

// current is the page being shown ('find', 'post' or 'mine'), so its link is marked.
// Returns the logged-in user { id, name }, or null, for pages that need to know.
export async function renderHeader(current) {
  const links = LINKS.map((link) => {
    const mark = link.page === current ? ' aria-current="page"' : '';
    return `<a href="${link.href}"${mark}>${link.text}</a>`;
  }).join('');

  $('#site-header').innerHTML = `
    <h1>Study Group Finder</h1>
    <p class="muted">Find, post and join study sessions for your courses.</p>
    <nav aria-label="Main" class="row">${links}</nav>
    <div id="account" class="row muted"></div>`;
  showFlash();

  let user = null;
  try {
    user = await api('GET', '/me');
  } catch {
    // 401: nobody is logged in
  }

  if (user) {
    $('#account').innerHTML = `
      <span>Signed in as ${esc(user.name)}</span>
      <button type="button" id="logout" class="link">Log out</button>`;
    $('#logout').addEventListener('click', logOut);
  } else {
    $('#account').innerHTML = `
      <a href="login.html">Log in</a>
      <a href="signup.html">Create account</a>`;
  }
  return user;
}

async function logOut() {
  await api('POST', '/logout');
  flash('You are logged out.');
  location.href = 'index.html';
}
