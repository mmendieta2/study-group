const express = require('express');
const {
  validateSession,
  createSession,
  getSessions,
  updateSession,
  deleteSession,
} = require('../models/sessionModel');
const requireLogin = require('../middleware/requireLogin');

const router = express.Router();

// HTTP status for each { ok: false, error } the session model can return
const ERROR_STATUS = {
  'Session not found': 404,
  'Not your session': 403,
  'Capacity cannot be less than the current RSVPs': 400,
};

function sendResult(res, result) {
  if (!result.ok) {
    return res.status(ERROR_STATUS[result.error] ?? 400).json({ error: result.error });
  }
  res.json({ ok: true });
}

// GET /api/sessions?course=&date=&location= -> array of sessions (all filters optional)
router.get('/sessions', (req, res) => {
  res.json(getSessions(req.query));
});

// POST /api/sessions  { course, title, date, time, location, capacity } -> 201 { id }
router.post('/sessions', requireLogin, (req, res) => {
  const data = req.body ?? {};
  const problem = validateSession(data);
  if (problem) {
    return res.status(400).json({ error: problem });
  }
  res.status(201).json(createSession(req.session.userId, data));
});

// PUT /api/sessions/:id  same body as POST -> { ok: true } (organizer only)
router.put('/sessions/:id', requireLogin, (req, res) => {
  const data = req.body ?? {};
  const problem = validateSession(data);
  if (problem) {
    return res.status(400).json({ error: problem });
  }
  sendResult(res, updateSession(Number(req.params.id), req.session.userId, data));
});

// DELETE /api/sessions/:id -> { ok: true } (organizer only)
router.delete('/sessions/:id', requireLogin, (req, res) => {
  sendResult(res, deleteSession(Number(req.params.id), req.session.userId));
});

module.exports = router;
