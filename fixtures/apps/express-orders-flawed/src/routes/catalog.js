const express = require('express');
const pool = require('../db');

const router = express.Router();

router.get('/:id', async (req, res, next) => {
  try {
    const result = await pool.query('SELECT id, name, price_cents FROM products WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'not_found' });
    }
    return res.json(result.rows[0]);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
