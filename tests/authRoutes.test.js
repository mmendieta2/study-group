const { describe, test } = require('node:test');
const assert = require('node:assert/strict');

const { useApi, call } = require('./apiHelpers');

useApi();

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
