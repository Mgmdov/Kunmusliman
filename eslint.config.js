// ESLint: только правила, которые ловят реальные ошибки (без стилистики).
// Модули — обычные <script>, общаются через глобальные переменные, поэтому no-undef выключен.
import globals from 'globals';

const bugRules = {
  'no-dupe-keys': 'error',
  'no-duplicate-case': 'error',
  'no-dupe-else-if': 'error',
  'no-dupe-args': 'error',
  'no-const-assign': 'error',
  'no-func-assign': 'error',
  'no-unreachable': 'error',
  'no-unsafe-finally': 'error',
  'no-self-assign': 'error',
  'no-self-compare': 'error',
  'no-sparse-arrays': 'error',
  'use-isnan': 'error',
  'valid-typeof': 'error',
  'no-unsafe-negation': 'error',
  'no-compare-neg-zero': 'error',
  'no-cond-assign': ['error', 'except-parens'],
  'no-debugger': 'error',
  'no-unused-private-class-members': 'error',
  'no-unmodified-loop-condition': 'error',
  'no-constant-binary-expression': 'error',
};

export default [
  { ignores: ['node_modules/**'] },
  {
    files: ['js/**/*.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'script', globals: { ...globals.browser, firebase: 'readonly' } },
    rules: bugRules,
  },
  {
    files: ['sw.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'script', globals: { ...globals.serviceworker } },
    rules: bugRules,
  },
  {
    files: ['scripts/**/*.mjs', 'tests/**/*.mjs', '*.config.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'module', globals: { ...globals.node } },
    rules: { ...bugRules, 'no-undef': 'error', 'no-unused-vars': 'warn' },
  },
];
