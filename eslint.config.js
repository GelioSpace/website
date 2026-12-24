import eslint from '@eslint/js';
import next from '@next/eslint-plugin-next';
import promise from 'eslint-plugin-promise';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores([
    '**/node_modules/',
    '**/dist/',
    '**/.next/',
    '**/.open-next/',
    '**/.wrangler/',
    '**/next-env.d.ts',
    'playground/',
  ]),
  eslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
    languageOptions: { parserOptions: { projectService: true } },
    plugins: { promise },
    rules: {
      // One style for waiting: async and await, with try and catch. Never then, catch or finally.
      'promise/prefer-await-to-then': ['error', { strict: true }],
      // Numbers are fine to interpolate; the default also rejects them.
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      // A cast tells the compiler to stop checking. Parse unknown data with a schema or narrow it.
      '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
    },
  },
  {
    files: ['apps/miniapp/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat['recommended-latest']],
  },
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    extends: [next.configs['core-web-vitals'], reactHooks.configs.flat['recommended-latest']],
    settings: { next: { rootDir: 'apps/web' } },
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(drizzle-orm|@geliospace/database(?!/site/))',
              message:
                'The tables hold names and invite links. Add a query to packages/database/src/site.',
            },
          ],
        },
      ],
    },
  },
);
