import js from '@eslint/js'
import globals from 'globals'

export default [
  {
    ignores: [
      '**/node_modules/**',
      'packages/*/client.js',
      'site/assets/screenshots/**',
      'coverage/**',
      '.client.body.cjs'
    ]
  },
  js.configs.recommended,
  {
    files: ['**/*.{js,mjs,cjs,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: { ...globals.browser, ...globals.node }
    },
    rules: {
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-empty': ['error', { allowEmptyCatch: true }]
    }
  },
  {
    files: ['packages/*/src/**/*.{js,jsx}', 'site/assets/**/*.js'],
    languageOptions: { globals: { ...globals.browser } }
  },
  {
    files: [
      'packages/*/scripts/**/*.mjs',
      'packages/*/test/**/*.mjs',
      'scripts/**/*.mjs',
      'tests/**/*.mjs',
      'eslint.config.js'
    ],
    languageOptions: { globals: { ...globals.node } }
  }
]
