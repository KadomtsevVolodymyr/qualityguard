const app = require('./app');
const config = require('./config');
const logger = require('./logger');

process.on('unhandledRejection', (err) => {
  logger.error({ err }, 'unhandled rejection');
});

const server = app.listen(config.port, () => {
  logger.info({ port: config.port }, 'listening');
});

module.exports = server;
