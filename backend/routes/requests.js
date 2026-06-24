/**
 * Smart Campus Portal — backend/routes/requests.js
 * Handles:
 *   POST /api/requests             (student — create request + optional image)
 *   GET  /api/requests/my          (student — own requests)
 *   GET  /api/requests/all         (admin   — all requests)
 *   PUT  /api/requests/:id/status  (admin   — update status)
 */

const express         = require('express');
const multer          = require('multer');
const path            = require('path');
const fs              = require('fs');
const pool            = require('../db');
const { verifyToken } = require('./auth');
const router          = express.Router();

// ── Multer Storage Config ─────────────────────────────────────
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir); // auto-create folder

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename:    (req, file, cb) => {
    // e.g. 1712834567890-photo.jpg
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e6);
    cb(null, unique + path.extname(file.originalname).toLowerCase());
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp/;
    const ext     = allowed.test(path.extname(file.originalname).toLowerCase());
    const mime    = allowed.test(file.mimetype);
    if (ext && mime) cb(null, true);
    else cb(new Error('Only image files are allowed (jpeg, jpg, png, gif, webp)'));
  }
});

// ── Middleware: admin only ────────────────────────────────────
function adminOnly(req, res, next) {
  if (req.user.role !== 'admin')
    return res.status(403).json({ error: 'Access denied. Admins only.' });
  next();
}

// ── POST /api/requests ────────────────────────────────────────
// Create a new service request (student), optional image
router.post('/', verifyToken, upload.single('image'), async (req, res) => {
  try {
    const { type, priority, location, description } = req.body;

    if (!type || !description)
      return res.status(400).json({ error: 'Type and description are required.' });

    const validTypes    = ['IT Issue', 'Maintenance', 'Lab Equipment', 'Other'];
    const validPriority = ['Low', 'Medium', 'High'];

    if (!validTypes.includes(type))
      return res.status(400).json({ error: 'Invalid request type.' });

    const safePriority = validPriority.includes(priority) ? priority : 'Low';

    // Build image URL if file was uploaded
    const image_url = req.file
      ? `/uploads/${req.file.filename}`
      : null;

    const [result] = await pool.query(
      `INSERT INTO requests (user_id, type, priority, location, description, image_url)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.user.id, type, safePriority, location || null, description, image_url]
    );

    const [rows] = await pool.query(
      'SELECT * FROM requests WHERE id = ?', [result.insertId]
    );

    return res.status(201).json({ message: 'Request submitted!', request: rows[0] });

  } catch (err) {
    // Multer file-type error
    if (err.message && err.message.includes('Only image')) {
      return res.status(400).json({ error: err.message });
    }
    console.error('Create request error:', err.message);
    return res.status(500).json({ error: 'Server error while submitting request.' });
  }
});

// ── GET /api/requests/my ──────────────────────────────────────
// Get requests submitted by the logged-in student
router.get('/my', verifyToken, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, type, priority, location, description, status, image_url,
              resolution_message, created_at, updated_at
       FROM requests
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [req.user.id]
    );
    res.setHeader('Cache-Control', 'no-store');
    return res.json({ requests: rows });
  } catch (err) {
    console.error('Get my requests error:', err.message);
    return res.status(500).json({ error: 'Server error fetching your requests.' });
  }
});

// ── GET /api/requests/all ─────────────────────────────────────
// Get ALL requests (admin only)
router.get('/all', verifyToken, adminOnly, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT r.id, r.type, r.priority, r.location, r.description, r.status,
              r.image_url, r.resolution_message, r.created_at, r.updated_at,
              u.name AS student_name, u.email AS student_email
       FROM requests r
       JOIN users u ON u.id = r.user_id
       ORDER BY
         FIELD(r.priority, 'High', 'Medium', 'Low'),
         r.created_at DESC`
    );
    res.setHeader('Cache-Control', 'no-store');
    return res.json({ requests: rows });
  } catch (err) {
    console.error('Get all requests error:', err.message);
    return res.status(500).json({ error: 'Server error fetching all requests.' });
  }
});

// ── PUT /api/requests/:id/status ─────────────────────────────
// Update request status (admin only)
router.put('/:id/status', verifyToken, adminOnly, async (req, res) => {
  try {
    const { id }     = req.params;
    const { status, resolution_message } = req.body;

    console.log(`[Debug] PUT /requests/${id}/status — status: ${status}, resolution_message: ${resolution_message !== undefined ? '"' + resolution_message + '"' : 'undefined'}`);

    const validStatuses = ['Pending', 'In Progress', 'Resolved'];
    if (!validStatuses.includes(status))
      return res.status(400).json({ error: `Invalid status. Use: ${validStatuses.join(', ')}` });

    let query = 'UPDATE requests SET status = ?';
    let params = [status];

    // Save resolution_message if provided (when resolving OR editing an already-resolved request)
    if (resolution_message !== undefined) {
      query += ', resolution_message = ?';
      params.push(resolution_message);
    }

    query += ' WHERE id = ?';
    params.push(id);

    const [result] = await pool.query(query, params);
    console.log(`[Debug] Updated rows: ${result.affectedRows}`);

    if (result.affectedRows === 0)
      return res.status(404).json({ error: 'Request not found.' });

    return res.json({ message: `Request #${id} marked as "${status}".` });

  } catch (err) {
    console.error('Update status error:', err.message);
    return res.status(500).json({ error: 'Server error while updating status.' });
  }
});

module.exports = router;
