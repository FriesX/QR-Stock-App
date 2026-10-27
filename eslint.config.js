const js = require('@eslint/js');
const globals = require('globals');
const react = require('eslint-plugin-react');

module.exports = [
  { ignores: ['**/node_modules/**', '**/dist/**', '**/coverage/**', 'server/uploads/**', '.agents/**', 'design-system/**'] },
  js.configs.recommended,
  {
    files: ['server/**/*.js', 'eslint.config.js', 'playwright.config.js', 'ecosystem.config.js', 'e2e/**/*.js'],
    languageOptions: { sourceType: 'commonjs', globals: { ...globals.node, ...globals.jest } },
    rules: { 'no-unused-vars': ['error', { argsIgnorePattern: '^_' }] },
  },
  {
    files: ['client/src/**/*.{js,jsx}', 'client/*.config.js'],
    plugins: { react },
    languageOptions: {
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: { ...globals.browser, ...globals.node, vi: 'readonly', describe: 'readonly', it: 'readonly', expect: 'readonly', test: 'readonly', beforeEach: 'readonly', afterEach: 'readonly' },
    },
    rules: {
      'react/jsx-uses-vars': 'error',
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
];
