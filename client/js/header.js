// Draws the header shared by every page into <header id="site-header">.
import { $ } from './api.js';

const LINKS = [
  { page: 'find', href: 'index.html', text: 'Find sessions' },
  { page: 'post', href: 'post.html', text: 'Post a session' },
  { page: 'mine', href: 'mine.html', text: 'My sessions' },
];

// current is the page being shown ('find', 'post' or 'mine'), so its link is marked
export function renderHeader(current) {
  const links = LINKS.map((link) => {
    const mark = link.page === current ? ' aria-current="page"' : '';
    return `<a href="${link.href}"${mark}>${link.text}</a>`;
  }).join('');

  $('#site-header').innerHTML = `
    <h1>Study Group Finder</h1>
    <p class="muted">Find, post and join study sessions for your courses.</p>
    <nav aria-label="Main" class="row">${links}</nav>
    <div id="account" class="row muted"></div>`;
}
