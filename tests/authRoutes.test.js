const { describe, test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

// helpers MUST be required before the app: it switches to an in-memory database
const { resetDb } = require('./helpers');
const app = require('../server/app');

let server;
let baseUrl;
before(() => {
  server = app.listen(0);
  baseUrl = `http://localhost:${server.address().port}`;
});
after(() => server.close());
beforeEach(resetDb);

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

const ana = { name: 'Ana Lopez', email: 'ana@example.com', password: 'some-password' };

describe('auth routes', () => {
  test('register logs the new user in', async () => {
    const reg = await call('POST', '/api/register', ana);
    assert.equal(reg.status, 201);
    const me = await call('GET', '/api/me', undefined, reg.cookie);
    assert.deepEqual(me.body, { id: reg.body.id, name: 'Ana Lopez' });
  });
  test('register rejects bad input and a used email', async () => {
    assert.equal((await call('POST', '/api/register', {})).status, 400);
    await call('POST', '/api/register', ana);
    const again = await call('POST', '/api/register', { ...ana, email: 'ANA@example.com' });
    assert.deepEqual([again.status, again.body], [409, { error: 'Email already registered' }]);
  });
  test('login works with the right password and gives 401 otherwise', async () => {
    await call('POST', '/api/register', ana);
    const ok = await call('POST', '/api/login', { email: ana.email, password: ana.password });
    assert.equal(ok.status, 200);
    const bad = await call('POST', '/api/login', { email: ana.email, password: 'wrong-password' });
    assert.deepEqual([bad.status, bad.body], [401, { error: 'Wrong email or password' }]);
  });
  test('logout ends the session', async () => {
    const { cookie } = await call('POST', '/api/register', ana);
    await call('POST', '/api/logout', undefined, cookie);
    assert.equal((await call('GET', '/api/me', undefined, cookie)).status, 401);
  });
});
