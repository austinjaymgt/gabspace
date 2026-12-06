import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', 'ios', 'android']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    rules: {
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
      // Flags the "setLoading(true), then fetch" pattern every page uses to
      // load data. Not a bug without the React Compiler (which we don't use),
      // so keep it visible as a warning rather than failing lint.
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
  // Vercel serverless functions run on Node, not in the browser.
  {
    files: ['api/**/*.js'],
    languageOptions: { globals: globals.node },
  },
])
