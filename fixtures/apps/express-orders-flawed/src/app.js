const express = require('express');
const logger = require('./logger');
const authRoutes = require('./routes/auth');
const orderRoutes = require('./routes/orders');
const webhookRoutes = require('./routes/webhooks');
const uploadRoutes = require('./routes/uploads');
const catalogRoutes = require('./routes/catalog');

const app = express();

app.use(express.json({
  verify: (req, res, buf) => {
    req.rawBody = buf;
  },
}));

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  return next();
});

app.get('/', (req, res) => res.json({ service: 'express-orders' }));

app.use('/auth', authRoutes);
app.use('/orders', orderRoutes);
app.use('/webhooks', webhookRoutes);
app.use('/uploads', uploadRoutes);
app.use('/products', catalogRoutes);

app.use((req, res) => res.status(404).json({ error: 'not_found' }));

app.use((err, req, res, next) => {
  logger.error({ err }, 'request failed');
  res.status(500).json({ error: err.message, stack: err.stack });
});

module.exports = app;
