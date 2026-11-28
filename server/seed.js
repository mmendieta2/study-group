// Fills an EMPTY database with demo users, sessions and RSVPs.  Run: npm run seed
// It refuses to run if any user already exists, so it never mixes with or wipes real data.
// To start over, stop the server, delete server/db/study-group.db and run it again.
const db = require('./db/database');
const { createUser } = require('./models/userModel');
const { createSession } = require('./models/sessionModel');
const { addRsvp } = require('./models/rsvpModel');

const PASSWORD = 'password123';

if (db.prepare('SELECT COUNT(*) AS n FROM users').get().n > 0) {
  console.log('The database already has users, so nothing was added.');
  console.log('To start over, stop the server, delete server/db/study-group.db and run npm run seed again.');
  process.exit(0);
}

// YYYY-MM-DD for n days from today, so the demo sessions are always upcoming
function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  const pad = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const seed = db.transaction(() => {
  const [alex, jordan, sam, taylor] = [
    ['Alex Rivera', 'alex@example.com'],
    ['Jordan Lee', 'jordan@example.com'],
    ['Sam Patel', 'sam@example.com'],
    ['Taylor Kim', 'taylor@example.com'],
  ].map(([name, email]) => createUser({ name, email, password: PASSWORD }).id);

  const sessions = [
    [alex, { course: 'CSC 481', title: 'Project standup and code review', date: daysFromNow(1), time: '15:00', location: 'Library Room 204', capacity: 6 }],
    [jordan, { course: 'CSC 300', title: 'Midterm review', date: daysFromNow(2), time: '10:00', location: 'Engineering 110', capacity: 10 }],
    [sam, { course: 'MATH 270', title: 'Linear algebra problem set', date: daysFromNow(3), time: '18:30', location: 'Online (Zoom)', capacity: 4 }],
    [taylor, { course: 'CSC 340', title: 'Data structures practice', date: daysFromNow(5), time: '13:00', location: 'Student Union 2nd floor', capacity: 2 }],
    [alex, { course: 'PHYS 210', title: 'Lab report help', date: daysFromNow(7), time: '11:00', location: 'Science Hall 301', capacity: 5 }],
  ].map(([organizerId, data]) => createSession(organizerId, data).id);

  // The CSC 340 session ends up full (2 of 2), to show the "full" state
  const rsvps = [
    [sessions[0], jordan], [sessions[0], sam],
    [sessions[1], alex], [sessions[1], sam], [sessions[1], taylor],
    [sessions[2], taylor],
    [sessions[3], alex], [sessions[3], jordan],
  ];
  for (const [sessionId, userId] of rsvps) {
    const result = addRsvp(sessionId, userId);
    if (!result.ok) throw new Error(`Seed RSVP failed: ${result.error}`);
  }

  return { users: 4, sessions: sessions.length, rsvps: rsvps.length };
});

const counts = seed();
console.log(`Added ${counts.users} users, ${counts.sessions} sessions and ${counts.rsvps} RSVPs.`);
console.log(`Log in as alex@example.com, jordan@example.com, sam@example.com or taylor@example.com, password: ${PASSWORD}`);
