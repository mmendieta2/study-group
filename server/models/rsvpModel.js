const db = require('../db/database');

// Returns how many people have an RSVP for the session (a number, 0 if none).
function getRsvpCount(sessionId) { 
    const row = db
        .prepare('SELECT COUNT(*) AS total FROM rsvps WHERE session_id = ?')
        .get(sessionId);

    return row.total;
}

// Adds an RSVP for the user. Returns an object, and does not throw for these cases:
//   { ok: true }
//   { ok: false, error: 'Session not found' }  the session id does not exist
//   { ok: false, error: 'Already RSVPed' }     this user already has an RSVP for it
//   { ok: false, error: 'Session full' }       the RSVP count has reached the capacity
// Check in that order. The capacity check and the insert must happen inside ONE
// db.transaction(), so two people cannot take the last spot at the same time.
function addRsvp(sessionId, userId) {
  const run = db.transaction(() => {
    const session = db.prepare('SELECT capacity FROM sessions WHERE id = ?').get(sessionId);
    if (!session) {
      return { ok: false, error: 'Session not found' };
    }

    const existing = db
      .prepare('SELECT 1 FROM rsvps WHERE session_id = ? AND user_id = ?')
      .get(sessionId, userId);
    if (existing) {
      return { ok: false, error: 'Already RSVPed' };
    }

    const { total } = db
      .prepare('SELECT COUNT(*) AS total FROM rsvps WHERE session_id = ?')
      .get(sessionId);
    if (total >= session.capacity) {
      return { ok: false, error: 'Session full' };
    }

    db.prepare('INSERT INTO rsvps (session_id, user_id) VALUES (?, ?)').run(sessionId, userId);
    return { ok: true };
  });

  return run();
}

// Removes the user's RSVP. Always returns { ok: true },
// even when the user had no RSVP for that session.
function removeRsvp(sessionId, userId) {
    db.prepare(
        'DELETE FROM rsvps WHERE session_id = ? AND user_id = ?'
    ).run(sessionId, userId);

    return { ok: true };
}

// Returns the sessions the user has an RSVP for, sorted by date, then time (earliest first).
// Returns [] if there are none. Each session looks like:
// { id, organizerId, course, title, date, time, location, capacity, rsvpCount }
// rsvpCount counts ALL RSVPs for that session, not only this user's.
function getMySessions(userId) {
  const sql = `
    SELECT
      s.id,
      s.organizer_id AS organizerId,
      s.course,
      s.title,
      s.date,
      s.time,
      s.location,
      s.capacity,
      (SELECT COUNT(*) FROM rsvps WHERE session_id = s.id) AS rsvpCount
    FROM sessions s
    WHERE s.id IN (SELECT session_id FROM rsvps WHERE user_id = ?)
    ORDER BY s.date ASC, s.time ASC
  `;

  return db.prepare(sql).all(userId);
}

module.exports = {
    getRsvpCount,
    addRsvp,
    removeRsvp,
    getMySessions
};