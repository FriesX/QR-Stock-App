const config = require('./config');
const { createApp } = require('./app');

if (config.jwtSecret === 'dev-secret-change-me' && process.env.NODE_ENV === 'production') {
  console.error('JWT_SECRET must be set in production');
  process.exit(1);
}

createApp().listen(config.port, () => {
  console.log(`QR Stock server listening on http://localhost:${config.port}`);
});
