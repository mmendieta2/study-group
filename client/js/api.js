// Helpers every page uses.

export const $ = (selector) => document.querySelector(selector);

// Escapes text before it goes into innerHTML, so a session title cannot inject HTML.
export function esc(value) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value).replace(/[&<>"']/g, (c) => map[c]);
}

// Calls the API. Returns the JSON body, or throws an Error with the server's message.
export async function api(method, path, body) {
  const res = await fetch('/api' + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body && JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}

// Shows a message in the page's #notice box. Pass isError for a red one. Empty text hides it.
export function showNotice(text, isError = false) {
  const notice = $('#notice');
  notice.textContent = text;
  notice.className = isError ? 'error' : '';
  notice.hidden = !text;
}

// Saves a message to show on the NEXT page, for example 'You are logged in.' before
// going to index.html. That page shows it once with showFlash().
export function flash(text) {
  sessionStorage.setItem('notice', text);
}

export function showFlash() {
  const text = sessionStorage.getItem('notice');
  if (!text) return;
  sessionStorage.removeItem('notice');
  showNotice(text);
}
