function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is required`);
  }
  return value;
}

module.exports = {
  port: Number(process.env.PORT) || 3000,
  databaseUrl: required('DATABASE_URL'),
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: '1h',
  uploadDir: process.env.UPLOAD_DIR || './uploads',
  corsOrigins: (process.env.CORS_ORIGINS || '').split(',').filter(Boolean),
  carrierWebhookSecret: required('CARRIER_WEBHOOK_SECRET'),
  stripeWebhookSecret: required('STRIPE_WEBHOOK_SECRET'),
};
