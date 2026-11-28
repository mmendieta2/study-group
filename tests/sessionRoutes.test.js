const { describe, test } = require('node:test');
const assert = require('node:assert/strict');

const { useApi, call, signUp } = require('./apiHelpers');

useApi();

const validData = { course: 'CSC300', title: 'Review', date: '2026-11-05', time: '10:00', location: 'Room 101', capacity: '5' };

describe('session routes', () => {
  test('creating a session needs a login', async () => {
    assert.equal((await call('POST', '/api/sessions', validData)).status, 401);
  });
  test('a created session shows up in the list with its organizer', async () => {
    const ana = await signUp();
    const created = await call('POST', '/api/sessions', validData, ana.cookie);
    assert.equal(created.status, 201);
    const list = await call('GET', '/api/sessions?course=csc');
    assert.deepEqual(list.body.map((s) => [s.id, s.organizerId]), [[created.body.id, ana.id]]);
  });
  test('bad input gives 400 with the validation message', async () => {
    const ana = await signUp();
    const res = await call('POST', '/api/sessions', { ...validData, title: ' ' }, ana.cookie);
    assert.deepEqual([res.status, res.body], [400, { error: 'Title is required' }]);
  });
  test('only the organizer can edit or delete', async () => {
    const ana = await signUp();
    const ben = await signUp();
    const { id } = (await call('POST', '/api/sessions', validData, ana.cookie)).body;

    assert.equal((await call('PUT', `/api/sessions/${id}`, validData, ben.cookie)).status, 403);
    assert.equal((await call('DELETE', `/api/sessions/${id}`, undefined, ben.cookie)).status, 403);

    const edited = await call('PUT', `/api/sessions/${id}`, { ...validData, title: 'New' }, ana.cookie);
    assert.equal(edited.status, 200);
    assert.equal((await call('DELETE', `/api/sessions/${id}`, undefined, ana.cookie)).status, 200);
    assert.equal((await call('DELETE', `/api/sessions/${id}`, undefined, ana.cookie)).status, 404);
  });
});
