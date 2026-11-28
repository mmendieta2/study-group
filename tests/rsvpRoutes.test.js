const { describe, test } = require('node:test');
const assert = require('node:assert/strict');

const { useApi, call, signUp } = require('./apiHelpers');

useApi();

const validData = { course: 'CSC300', title: 'Review', date: '2026-11-05', time: '10:00', location: 'Room 101', capacity: '1' };

// Creates a session with room for one person. Returns its id.
async function makeSession() {
  const organizer = await signUp();
  return (await call('POST', '/api/sessions', validData, organizer.cookie)).body.id;
}

describe('rsvp routes', () => {
  test('RSVPing needs a login', async () => {
    const id = await makeSession();
    assert.equal((await call('POST', `/api/sessions/${id}/rsvp`)).status, 401);
    assert.equal((await call('GET', '/api/my-sessions')).status, 401);
  });
  test('joining shows the session in my-sessions, leaving removes it', async () => {
    const id = await makeSession();
    const ana = await signUp();
    assert.equal((await call('POST', `/api/sessions/${id}/rsvp`, undefined, ana.cookie)).status, 200);
    const mine = await call('GET', '/api/my-sessions', undefined, ana.cookie);
    assert.deepEqual(mine.body.map((s) => [s.id, s.rsvpCount]), [[id, 1]]);

    await call('DELETE', `/api/sessions/${id}/rsvp`, undefined, ana.cookie);
    assert.deepEqual((await call('GET', '/api/my-sessions', undefined, ana.cookie)).body, []);
  });
  test('gives 409 when already RSVPed or full, and 404 for an unknown session', async () => {
    const id = await makeSession();
    const ana = await signUp();
    const ben = await signUp();
    await call('POST', `/api/sessions/${id}/rsvp`, undefined, ana.cookie);

    const again = await call('POST', `/api/sessions/${id}/rsvp`, undefined, ana.cookie);
    assert.deepEqual([again.status, again.body], [409, { error: 'Already RSVPed' }]);
    const full = await call('POST', `/api/sessions/${id}/rsvp`, undefined, ben.cookie);
    assert.deepEqual([full.status, full.body], [409, { error: 'Session full' }]);
    assert.equal((await call('POST', '/api/sessions/999/rsvp', undefined, ana.cookie)).status, 404);
  });
});
