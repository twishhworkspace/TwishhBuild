const path = require('path');

module.exports = {
  PORT: process.env.PORT || 5000,
  HOST: process.env.HOST || '0.0.0.0',
  FRONTEND_DIR: path.join(__dirname, '..', 'frontend'),
  DATABASE_DIR: path.join(__dirname, '..', 'database')
};
