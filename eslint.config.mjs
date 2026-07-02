import js from '@eslint/js'
import eslintConfigPrettier from 'eslint-config-prettier'
import eslintPluginReact from 'eslint-plugin-react'
import eslintPluginReactHooks from 'eslint-plugin-react-hooks'
import eslintPluginReactRefresh from 'eslint-plugin-react-refresh'
import globals from 'globals'

const browserAppFiles = [
  'src/**/*.{js,jsx}',
  'landing/**/*.js',
  'vite.config.mjs',
  'eslint.config.mjs'
]

const nodeFiles = ['jest.config.cjs', 'jest.setup.js', 'scripts/**/*.mjs']

const testFiles = [
  '**/*.{test,spec}.{js,jsx}',
  '**/__tests__/**/*.{js,jsx}',
  '**/__mocks__/**/*.{js,jsx}'
]

const sharedFiles = ['src/shared/**/*.js']

export default [
  {
    ignores: [
      '**/node_modules',
      '**/dist',
      '**/dist-web',
      '**/out',
      '**/coverage',
      '**/.eslintcache',
      'supabase/functions/**'
    ]
  },
  js.configs.recommended,
  eslintPluginReact.configs.flat.recommended,
  eslintPluginReact.configs.flat['jsx-runtime'],
  {
    settings: {
      react: {
        version: 'detect'
      }
    }
  },
  {
    files: ['**/*.{js,jsx,mjs,cjs}'],
    plugins: {
      'react-hooks': eslintPluginReactHooks,
      'react-refresh': eslintPluginReactRefresh
    },
    rules: {
      ...eslintPluginReactHooks.configs.recommended.rules,
      ...eslintPluginReactRefresh.configs.vite.rules,
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true, allowExportNames: ['useToast'] }
      ],
      'react/prop-types': 'off',
      'react/no-unescaped-entities': 'off',
      'react-hooks/exhaustive-deps': 'warn',
      'no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_'
        }
      ]
    }
  },
  {
    files: browserAppFiles,
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.es2021,
        process: 'readonly'
      }
    }
  },
  {
    files: sharedFiles,
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.es2021
      }
    }
  },
  {
    files: nodeFiles,
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.es2021
      }
    }
  },
  {
    files: testFiles,
    languageOptions: {
      globals: {
        ...globals.jest,
        ...globals.browser,
        ...globals.es2021
      }
    }
  },
  eslintConfigPrettier
]
