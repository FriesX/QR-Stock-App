module.exports = {
  apps: [
    {
      name: 'qr-stock',
      cwd: './server',
      script: 'src/index.js',
      env: { NODE_ENV: 'production', PORT: 4000 },
    },
  ],
};
