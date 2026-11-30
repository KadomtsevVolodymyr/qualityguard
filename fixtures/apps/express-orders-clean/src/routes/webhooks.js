const express = require('express');
const config = require('../config');
const logger = require('../logger');
const pool = require('../db');
const { verifyHmacSignature } = require('../middleware/hmac');

const router = express.Router();

router.post(
  '/stripe',
  verifyHmacSignature(config.stripeWebhookSecret, 'x-stripe-signature'),
  async (req, res, next) => {
    try {
      const event = req.body;
      logger.info({ type: event.type, id: event.id }, 'stripe event received');
      if (event.type === 'payment_intent.succeeded') {
        await pool.query(
          "UPDATE orders SET status = 'paid' WHERE payment_intent_id = $1",
          [event.data.object.id]
        );
      }
      return res.json({ received: true });
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/carrier',
  verifyHmacSignature(config.carrierWebhookSecret, 'x-carrier-signature'),
  async (req, res, next) => {
    try {
      const event = req.body;
      if (event.type === 'shipment.delivered') {
        await pool.query(
          "UPDATE orders SET status = 'delivered' WHERE id = $1",
          [event.data.order_id]
        );
      }
      return res.json({ received: true });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
