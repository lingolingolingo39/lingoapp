const expoConfig = require('eslint-config-expo/flat');
const prettier = require('eslint-config-prettier');

module.exports = [
  ...expoConfig,
  prettier,
  { ignores: ['dist/*', 'docs/*', 'node_modules/*', 'proxy/*'] },
];
