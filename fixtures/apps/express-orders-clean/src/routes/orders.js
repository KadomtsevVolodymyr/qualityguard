const express = require('express');
const logger = require('../logger');
const pool = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const SORT_ORDERS = new Map([
  ['newest', 'created_at DESC'],
  ['oldest', 'created_at ASC'],
  ['amount', 'total_cents DESC'],
]);

const STATUSES = ['pending', 'paid', 'delivered', 'cancelled'];

async function loadOwnedOrder(userId, orderId) {
  const result = await pool.query(
    'SELECT id, user_id, status, total_cents, created_at FROM orders WHERE id = $1 AND user_id = $2',
    [orderId, userId]
  );
  return result.rows[0] || null;
}

router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const sort = SORT_ORDERS.get(req.query.sort) || SORT_ORDERS.get('newest');
    const status = req.query.status;
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
    const params = [req.user.sub];
    let sql = 'SELECT id, user_id, status, total_cents, created_at FROM orders WHERE user_id = $1';
    if (status) {
      params.push(status);
      sql += ' AND status = $' + params.length;
    }
    sql += ' ORDER BY ' + sort;
    params.push(limit);
    sql += ' LIMIT $' + params.length;
    const result = await pool.query(sql, params);
    return res.json({ items: result.rows });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const order = await loadOwnedOrder(req.user.sub, req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'not_found' });
    }
    return res.json(order);
  } catch (err) {
    return next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { items, total_cents } = req.body;
    if (!Array.isArray(items) || items.length === 0 || !Number.isInteger(total_cents) || total_cents < 0) {
      return res.status(400).json({ error: 'invalid_input' });
    }
    const result = await pool.query(
      'INSERT INTO orders (user_id, status, total_cents, items) VALUES ($1, $2, $3, $4) RETURNING *',
      [req.user.sub, 'pending', total_cents, JSON.stringify(items)]
    );
    logger.info({ userId: req.user.sub, orderId: result.rows[0].id }, 'order created');
    return res.status(201).json(result.rows[0]);
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const order = await loadOwnedOrder(req.user.sub, req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'not_found' });
    }
    const { status } = req.body;
    if (!STATUSES.includes(status)) {
      return res.status(400).json({ error: 'invalid_status' });
    }
    const result = await pool.query(
      'UPDATE orders SET status = $1 WHERE id = $2 RETURNING *',
      [status, order.id]
    );
    return res.json(result.rows[0]);
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const order = await loadOwnedOrder(req.user.sub, req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'not_found' });
    }
    await pool.query('DELETE FROM orders WHERE id = $1', [order.id]);
    return res.status(204).end();
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
