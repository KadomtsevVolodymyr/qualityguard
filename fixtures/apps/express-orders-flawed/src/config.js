module.exports = {
  port: Number(process.env.PORT) || 3000,
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: 'jwt-secret-FAKE-do-not-use-0f3a9c7e',
  jwtExpiresIn: '1h',
  uploadDir: process.env.UPLOAD_DIR || './uploads',
  carrierWebhookSecret: process.env.CARRIER_WEBHOOK_SECRET,
};
