module.exports = {
  root: true,
  extends: '@react-native',
  // Generated, one long line of numbers.
  ignorePatterns: ['src/model/routes/routes.baked.ts'],
  overrides: [
    {
      files: ['*.ts', '*.tsx'],
      rules: { '@typescript-eslint/no-explicit-any': 'error' },
    },
  ],
};
