module.exports = {
  apps: [
    {
      name: 'qr-stock',
      cwd: './server',
      script: 'src/index.js',
      instances: 1,
      autorestart: true,
      max_memory_restart: '512M',
      env: { NODE_ENV: 'production', PORT: 4000 },
    },
  ],
};
