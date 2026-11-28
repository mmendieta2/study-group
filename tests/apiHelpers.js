// Starts the app on a free port for one test file and sends JSON requests to it.
// Require this BEFORE any model: it loads helpers.js, which switches to an in-memory database.
const { before, after, beforeEach } = require('node:test');
const { resetDb } = require('./helpers');
const app = require('../server/app');

let server;
let baseUrl;

// Call once at the top of a test file.
function useApi() {
  before(() => {
    server = app.listen(0);
    baseUrl = `http://localhost:${server.address().port}`;
  });
  after(() => server.close());
  beforeEach(resetDb);
}

// Sends a JSON request. Pass the cookie from an earlier response to stay logged in.
async function call(method, path, body, cookie) {
  const res = await fetch(baseUrl + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) },
    body: body && JSON.stringify(body),
  });
  const setCookie = res.headers.getSetCookie()[0];
  return { status: res.status, body: await res.json(), cookie: setCookie?.split(';')[0] ?? cookie };
}

let count = 0;

// Registers a new user. Returns { id, cookie } for making logged-in requests.
async function signUp() {
  count++;
  const res = await call('POST', '/api/register', {
    name: `User ${count}`, email: `api${count}@example.com`, password: 'some-password',
  });
  return { id: res.body.id, cookie: res.cookie };
}

module.exports = { useApi, call, signUp };
