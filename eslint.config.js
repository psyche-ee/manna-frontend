import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      // This app loads API data from effects when the active project changes.
      'react-hooks/set-state-in-effect': 'off',
    },
  },
  {
    files: [
      'src/auth.tsx',
      'src/projects.tsx',
      'src/components/ui.tsx',
      'src/components/ui/**/*.tsx',
    ],
    rules: {
      // These modules intentionally co-locate context hooks and shared helpers
      // with their providers and components. shadcn primitives also export
      // style variants alongside their components.
      'react-refresh/only-export-components': 'off',
    },
  },
])
