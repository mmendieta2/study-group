const db = require('../db/database');

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/; // Regex pattern for date validation (YYYY-MM-DD)
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/; // Regex pattern for time validation (HH:MM)
const MIN_CAPACITY = 1;
const MAX_CAPACITY = 100;

// DATA EXAMPLE
//={ course: 'CSC300', title: 'Software Development', date: 'YYYY-MM-DD', time: 'HH:MM', location: 'Room 101', capacity: '5' }

// Returns null if the data is valid.
// Otherwise returns a string: the message for the FIRST problem found.
// Check order: course, title, date, time, location, capacity.
function validateSession(data) {
    if (typeof data.course !== 'string' || data.course.trim() === '') {
        return 'Course is required';
    }

    if (typeof data.title !== 'string' || data.title.trim() === '') {
        return 'Title is required';
    }

    if (data.date === '') {
        return 'Date is required';
    }

    if (typeof data.date !== 'string' || !DATE_PATTERN.test(data.date)) {
        return 'Date is not valid';
    }

    const [year, month, day] = data.date.split('-').map(Number);
    const parsedDate = new Date(Date.UTC(year, month - 1, day));

    if (
        parsedDate.getUTCFullYear() !== year ||
        parsedDate.getUTCMonth() !== month - 1 ||
        parsedDate.getUTCDate() !== day
    ) {
        return 'Date is not valid';
    }

    if (data.time === '') {
        return 'Time is required';
    }

    if (typeof data.time !== 'string' || !TIME_PATTERN.test(data.time)) {
        return 'Time is not valid';
    }

    if (typeof data.location !== 'string' || data.location.trim() === '') {
        return 'Location is required';
    }

    if (data.capacity === '' || data.capacity === null || data.capacity === undefined) {
        return 'Capacity is required';
    }

    const capacity = Number(data.capacity);

    if (
        !Number.isInteger(capacity) ||
        capacity < MIN_CAPACITY ||
        capacity > MAX_CAPACITY
    ) {
        return 'Capacity must be a whole number from 1 to 100';
    }

    return null;
}


// Saves a session and returns { id } of the new row. The data is already validated.
// - saves course, title and location with surrounding spaces removed
// - saves capacity as a whole number (the string '5' is saved as 5)
// - throws if organizerId is not an existing user (the database rejects it)
function createSession(organizerId, data) {
    const result = db.prepare(`
        INSERT INTO sessions
        (organizer_id, course, title, date, time, location, capacity)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
        organizerId,
        data.course.trim(),
        data.title.trim(),
        data.date,
        data.time,
        data.location.trim(),
        Number(data.capacity)
    );

    return { id: result.lastInsertRowid };
}

// A session in the results looks like:
// { id, organizerId, course, title, date, time, location, capacity, rsvpCount }
// rsvpCount is the number of rows in the rsvps table for that session.

// filters = { course, date, location } (all optional)
// Returns an array of sessions sorted by date, then time (earliest first).
// Returns [] when nothing matches.
// - course and location: case-insensitive "contains" match
// - date: exact match (YYYY-MM-DD)
// - filters are combined with AND; missing or blank filters are ignored
function escapeLike(str) {
  return str.replace(/[\\%_]/g, '\\$&');
}

function getSessions(filters = {}) {
  const conditions = [];
  const params = [];

  if (typeof filters.course === 'string' && filters.course.trim() !== '') {
    conditions.push("LOWER(s.course) LIKE ? ESCAPE '\\'");
    params.push(`%${escapeLike(filters.course.trim().toLowerCase())}%`);
  }

  if (typeof filters.location === 'string' && filters.location.trim() !== '') {
    conditions.push("LOWER(s.location) LIKE ? ESCAPE '\\'");
    params.push(`%${escapeLike(filters.location.trim().toLowerCase())}%`);
  }

  if (typeof filters.date === 'string' && filters.date.trim() !== '') {
    conditions.push('s.date = ?');
    params.push(filters.date.trim());
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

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
      COUNT(r.session_id) AS rsvpCount
    FROM sessions s
    LEFT JOIN rsvps r ON r.session_id = s.id
    ${whereClause}
    GROUP BY s.id
    ORDER BY s.date ASC, s.time ASC
  `;

  return db.prepare(sql).all(...params);
}

// Deletes a session. Only its organizer may do this. Its RSVPs go with it (ON DELETE CASCADE).
// Returns { ok: true }, or { ok: false, error: 'Session not found' | 'Not your session' }.
function deleteSession(id, organizerId) {
    const session = db.prepare('SELECT organizer_id FROM sessions WHERE id = ?').get(id);
    if (!session) {
        return { ok: false, error: 'Session not found' };
    }
    if (session.organizer_id !== organizerId) {
        return { ok: false, error: 'Not your session' };
    }

    db.prepare('DELETE FROM sessions WHERE id = ?').run(id);
    return { ok: true };
}

// Updates a session. Only its organizer may do this. The data is already validated
// (see validateSession) and is saved the same way createSession saves it.
// Returns { ok: true }, or { ok: false, error } with one of:
//   'Session not found', 'Not your session',
//   'Capacity cannot be less than the current RSVPs' (nobody gets bumped)
// The RSVP count check and the update run in ONE transaction, like addRsvp.
function updateSession(id, organizerId, data) {
    const run = db.transaction(() => {
        const session = db.prepare('SELECT organizer_id FROM sessions WHERE id = ?').get(id);
        if (!session) {
            return { ok: false, error: 'Session not found' };
        }
        if (session.organizer_id !== organizerId) {
            return { ok: false, error: 'Not your session' };
        }

        const capacity = Number(data.capacity);
        const { total } = db
            .prepare('SELECT COUNT(*) AS total FROM rsvps WHERE session_id = ?')
            .get(id);
        if (capacity < total) {
            return { ok: false, error: 'Capacity cannot be less than the current RSVPs' };
        }

        db.prepare(`
            UPDATE sessions
            SET course = ?, title = ?, date = ?, time = ?, location = ?, capacity = ?
            WHERE id = ?
        `).run(
            data.course.trim(),
            data.title.trim(),
            data.date,
            data.time,
            data.location.trim(),
            capacity,
            id
        );
        return { ok: true };
    });

    return run();
}

module.exports = {
    validateSession,
    createSession,
    getSessions,
    deleteSession,
    updateSession
};