// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
    rules: {
      // react-native-svg exposes its React Native entry through the package's `react-native`
      // field. The generic import resolver does not follow that field, while Metro and
      // TypeScript do.
      'import/no-unresolved': ['error', { ignore: ['^react-native-svg$'] }],
    },
  },
]);
