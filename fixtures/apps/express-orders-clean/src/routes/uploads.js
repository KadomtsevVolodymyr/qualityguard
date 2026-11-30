const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const config = require('../config');
const pool = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'application/pdf']);

const upload = multer({
  storage: multer.diskStorage({
    destination: config.uploadDir,
    filename: (req, file, cb) => cb(null, crypto.randomUUID()),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, ALLOWED_TYPES.has(file.mimetype)),
});

router.use(requireAuth);

router.post('/', upload.single('file'), async (req, res, next) => {
  try {
    const stored = req.file;
    if (!stored) {
      return res.status(415).json({ error: 'unsupported_file' });
    }
    const result = await pool.query(
      'INSERT INTO uploads (user_id, path, mime_type, size_bytes) VALUES ($1, $2, $3, $4) RETURNING id',
      [req.user.sub, stored.path, stored.mimetype, stored.size]
    );
    return res.status(201).json({ id: result.rows[0].id });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
