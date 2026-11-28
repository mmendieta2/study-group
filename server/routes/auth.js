const express = require('express');
const {
  validateRegistration,
  createUser,
  findUserById,
  verifyLogin,
} = require('../models/userModel');
const requireLogin = require('../middleware/requireLogin');

const router = express.Router();

// A fresh session id on every login, so an old cookie cannot be reused (session fixation).
function logIn(req, user) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.userId = user.id;
      resolve();
    });
  });
}

// POST /api/register  { name, email, password } -> 201 { id, name }, and logged in
router.post('/register', async (req, res) => {
  const body = req.body ?? {};
  // Missing fields become '' so validateRegistration gives a normal message instead of crashing
  const data = {
    name: String(body.name ?? ''),
    email: String(body.email ?? ''),
    password: String(body.password ?? ''),
  };

  const problem = validateRegistration(data);
  if (problem) {
    return res.status(400).json({ error: problem });
  }

  let user;
  try {
    user = createUser(data);
  } catch (err) {
    if (err.message === 'Email already registered') {
      return res.status(409).json({ error: err.message });
    }
    throw err;
  }

  await logIn(req, user);
  res.status(201).json(user);
});

// POST /api/login  { email, password } -> { id, name }, or 401
router.post('/login', async (req, res) => {
  const body = req.body ?? {};
  const user = verifyLogin(String(body.email ?? '').trim(), String(body.password ?? ''));
  if (!user) {
    return res.status(401).json({ error: 'Wrong email or password' });
  }

  await logIn(req, user);
  res.json(user);
});

// POST /api/logout -> { ok: true }
router.post('/logout', (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('connect.sid');
    res.json({ ok: true });
  });
});

// GET /api/me -> { id, name } of the logged-in user, or 401
router.get('/me', requireLogin, (req, res) => {
  const user = findUserById(req.session.userId);
  if (!user) {
    return res.status(401).json({ error: 'Not logged in' });
  }
  res.json(user);
});

module.exports = router;
