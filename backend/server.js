/**
 * Smart Campus Portal — backend/server.js
 * Express entry point. Mounts auth and request routes.
 */

require('dotenv').config();
const express   = require('express');
const cors      = require('cors');
const path      = require('path');
const app       = express();

// ── Middleware ───────────────────────────────────────────────
// Allow requests from file:// (local HTML) and any localhost port
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (file://, Postman, curl)
    callback(null, true);
  },
  credentials: true
}));
app.use(express.json());

// ── Serve uploaded images as static files ─────────────────────
// Access via: http://localhost:3000/uploads/filename.jpg
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Serve frontend static files ───────────────────────────────
// Access your portal at: http://localhost:3000/index.html
app.use(express.static(path.join(__dirname, '..', 'smart campus portal')));

// ── Request logger ────────────────────────────────────────────
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);
  next();
});

// ── Routes ───────────────────────────────────────────────────
app.use('/api/auth',     require('./routes/auth'));
app.use('/api/requests', require('./routes/requests'));

// ── Health check ─────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({ message: '🌿 Smart Campus API is running!' });
});

// ── Global error handler ─────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Server Error:', err.message);
  res.status(500).json({ error: 'Internal server error' });
});

// ── Start ─────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});

