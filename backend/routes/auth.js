/**
 * Smart Campus Portal — backend/routes/auth.js
 * Handles: POST /api/auth/signup
 *          POST /api/auth/login
 *          GET  /api/auth/me
 */

const express  = require('express');
const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');
const pool     = require('../db');
const router   = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'changeme';

// ── Middleware: verify JWT ────────────────────────────────────
function verifyToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // "Bearer <token>"

  if (!token) return res.status(401).json({ error: 'No token provided. Please log in.' });

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) return res.status(401).json({ error: 'Invalid or expired token. Please log in again.' });
    req.user = decoded; // { id, email, role }
    next();
  });
}

// ── POST /api/auth/signup ─────────────────────────────────────
router.post('/signup', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    // ── Validation ────────────────────────────────────────
    if (!name || !email || !password)
      return res.status(400).json({ error: 'Name, email, and password are required.' });

    if (password.length < 6)
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });

    const validRole = ['student', 'admin'].includes(role) ? role : 'student';

    // ── Check duplicate email ─────────────────────────────
    const [existing] = await pool.query(
      'SELECT id FROM users WHERE email = ?', [email.toLowerCase().trim()]
    );
    if (existing.length > 0)
      return res.status(409).json({ error: 'An account with this email already exists.' });

    // ── Hash password & insert ────────────────────────────
    const hashed = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [name.trim(), email.toLowerCase().trim(), hashed, validRole]
    );

    // ── Issue JWT ─────────────────────────────────────────
    const token = jwt.sign(
      { id: result.insertId, email: email.toLowerCase().trim(), role: validRole },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(201).json({
      message: 'Account created successfully!',
      token,
      user: { id: result.insertId, name: name.trim(), email: email.toLowerCase().trim(), role: validRole }
    });

  } catch (err) {
    console.error('Signup error:', err.message);
    return res.status(500).json({ error: 'Server error during signup.' });
  }
});

// ── POST /api/auth/login ──────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password)
      return res.status(400).json({ error: 'Email and password are required.' });

    // ── Find user ─────────────────────────────────────────
    const [rows] = await pool.query(
      'SELECT * FROM users WHERE email = ?', [email.toLowerCase().trim()]
    );
    if (rows.length === 0)
      return res.status(401).json({ error: 'No account found with this email.' });

    const user = rows[0];

    // ── Role check ────────────────────────────────────────
    if (role && user.role !== role)
      return res.status(403).json({
        error: `This account is registered as "${user.role}". Please select the correct role.`
      });

    // ── Password check ────────────────────────────────────
    const match = await bcrypt.compare(password, user.password);
    if (!match)
      return res.status(401).json({ error: 'Incorrect password.' });

    // ── Issue JWT ─────────────────────────────────────────
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      message: 'Login successful!',
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role }
    });

  } catch (err) {
    console.error('Login error:', err.message);
    return res.status(500).json({ error: 'Server error during login.' });
  }
});

// ── GET /api/auth/me ──────────────────────────────────────────
router.get('/me', verifyToken, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, email, role, created_at FROM users WHERE id = ?', [req.user.id]
    );
    if (rows.length === 0)
      return res.status(404).json({ error: 'User not found.' });

    return res.json({ user: rows[0] });
  } catch (err) {
    console.error('Me error:', err.message);
    return res.status(500).json({ error: 'Server error.' });
  }
});

// Export verifyToken so requests.js can reuse it
module.exports = router;
module.exports.verifyToken = verifyToken;
