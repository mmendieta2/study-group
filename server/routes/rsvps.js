const express = require('express');
const { addRsvp, removeRsvp, getMySessions } = require('../models/rsvpModel');
const requireLogin = require('../middleware/requireLogin');

const router = express.Router();

// HTTP status for each { ok: false, error } addRsvp can return
const ERROR_STATUS = {
  'Session not found': 404,
  'Already RSVPed': 409,
  'Session full': 409,
};

// POST /api/sessions/:id/rsvp -> { ok: true }
router.post('/sessions/:id/rsvp', requireLogin, (req, res) => {
  const result = addRsvp(Number(req.params.id), req.session.userId);
  if (!result.ok) {
    return res.status(ERROR_STATUS[result.error] ?? 400).json({ error: result.error });
  }
  res.json(result);
});

// DELETE /api/sessions/:id/rsvp -> { ok: true }, even if there was no RSVP
router.delete('/sessions/:id/rsvp', requireLogin, (req, res) => {
  res.json(removeRsvp(Number(req.params.id), req.session.userId));
});

// GET /api/my-sessions -> the sessions the logged-in user has an RSVP for
router.get('/my-sessions', requireLogin, (req, res) => {
  res.json(getMySessions(req.session.userId));
});

module.exports = router;
