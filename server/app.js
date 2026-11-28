const path = require('node:path');
const express = require('express');
const session = require('express-session');

require('./db/database'); // opens the database and creates tables on startup

const app = express();

app.use(express.json());

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'dev-only-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    },
  })
);

app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

app.use('/api', require('./routes/auth'));
app.use('/api', require('./routes/sessions'));
app.use('/api', require('./routes/rsvps'));

// Unknown /api routes get a JSON error instead of an HTML page
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// The frontend. Keep this LAST so the API routes above win.
app.use(express.static(path.join(__dirname, '..', 'client')));

// Errors thrown in any route come back as JSON instead of an HTML page.
// Bad requests (like broken JSON) keep their 4xx status; anything else is a 500.
app.use((err, req, res, next) => {
  const status = err.status >= 400 && err.status < 500 ? err.status : 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Something went wrong' : err.message });
});

module.exports = app;