const app = require('./app');
const config = require('./config');
const logger = require('./logger');
const pool = require('./db');

process.on('unhandledRejection', (err) => {
  logger.error({ err }, 'unhandled rejection');
});

const server = app.listen(config.port, () => {
  logger.info({ port: config.port }, 'listening');
});

function shutdown(signal) {
  logger.info({ signal }, 'shutting down');
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

module.exports = server;
