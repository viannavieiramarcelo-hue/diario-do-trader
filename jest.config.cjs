/**
 * Configuração do Jest para aplicação React (web).
 *
 * Serviços em src/services/* são substituídos por __mocks__ correspondentes
 * (facades + supabaseAdapter), evitando Supabase/import.meta nos testes.
 *
 * coverageThreshold aplica-se só aos módulos em collectCoverageFrom (gate CI — Fase D.2).
 */

function mockService(moduleName, mockName = moduleName) {
  const mockPath = `<rootDir>/src/services/__mocks__/${mockName}.js`
  const escaped = moduleName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return {
    [`<rootDir>/src/services/${moduleName}.js`]: mockPath,
    [`^.+[\\\\/]services[\\\\/]${escaped}(\\.js)?$`]: mockPath
  }
}

module.exports = {
  testEnvironment: 'jsdom',

  moduleFileExtensions: ['js', 'jsx'],

  transform: {
    '^.+\\.(js|jsx)$': 'babel-jest'
  },

  testMatch: ['**/__tests__/**/*.test.js', '**/__tests__/**/*.test.jsx', '**/*.test.js'],

  collectCoverageFrom: [
    'src/shared/atlas/atlasModel.js',
    'src/shared/atlasAccess.js',
    'src/shared/audit/auditActions.js',
    'src/shared/cache/sessionRequestCache.js',
    'src/shared/dataRetentionPolicy.js',
    'src/shared/diary/diaryListPolicy.js',
    'src/shared/diary/dayDebriefPolicy.js',
    'src/shared/atlas/voicePolicy.js',
    'src/shared/import/profitCsvBulk.js',
    'src/shared/import/profitCsvPolicy.js',
    'src/shared/subscription/subscriptionAccessCore.js',
    'src/shared/supabase/supabaseEnv.js',
    'src/shared/trade/tradeColumns.js',
    'src/utils/math/**/*.js',
    '!src/utils/math/index.js',
    'src/utils/atlasErrors.js',
    'src/utils/atlasInvokeErrors.js',
    'src/utils/behavioralCategorization.js',
    'src/utils/holidays.js',
    'src/utils/performanceTooltips.js',
    'src/utils/stats/computeStatsData.js'
  ],

  coverageThreshold: {
    './src/shared/': {
      branches: 69,
      functions: 80,
      lines: 85,
      statements: 80
    },
    './src/utils/math/': {
      branches: 60,
      functions: 80,
      lines: 80,
      statements: 80
    },
    './src/utils/atlasErrors.js': {
      branches: 40,
      functions: 80,
      lines: 55,
      statements: 55
    },
    './src/utils/atlasInvokeErrors.js': {
      branches: 60,
      functions: 80,
      lines: 65,
      statements: 65
    },
    './src/utils/behavioralCategorization.js': {
      branches: 75,
      functions: 85,
      lines: 84,
      statements: 84
    },
    './src/utils/holidays.js': {
      branches: 85,
      functions: 90,
      lines: 90,
      statements: 90
    },
    './src/utils/performanceTooltips.js': {
      branches: 45,
      functions: 35,
      lines: 70,
      statements: 70
    },
    './src/utils/stats/computeStatsData.js': {
      branches: 45,
      functions: 90,
      lines: 90,
      statements: 90
    }
  },

  coverageDirectory: 'coverage',

  coverageReporters: ['text', 'lcov', 'json-summary'],

  clearMocks: true,

  moduleNameMapper: {
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
    '^.+\\?worker$': '<rootDir>/src/workers/__mocks__/statsWorker.js',
    '^.*/utils/logger$': '<rootDir>/src/utils/__mocks__/logger.js',
    ...mockService('apiClient'),
    ...mockService('supabaseAdapter'),
    ...mockService('tradesClient'),
    ...mockService('tradesService', 'tradesClient'),
    ...mockService('settingsClient'),
    ...mockService('settingsService', 'settingsClient'),
    ...mockService('fiscalClient'),
    ...mockService('fiscalService', 'fiscalClient'),
    ...mockService('pregaoFiscalClient'),
    ...mockService('pregaoFiscalService', 'pregaoFiscalClient'),
    ...mockService('dayDebriefClient'),
    ...mockService('dayDebriefService', 'dayDebriefClient'),
    ...mockService('mediaService'),
    ...mockService('mediaClient'),
    ...mockService('importClient'),
    ...mockService('importService'),
    ...mockService('atlasClient'),
    ...mockService('atlasService'),
    ...mockService('accountService'),
    ...mockService('auditService'),
    '<rootDir>/src/lib/supabaseClient.js': '<rootDir>/src/lib/__mocks__/supabaseClient.js',
    '^.+[\\\\/]lib[\\\\/]supabaseClient(\\.js)?$': '<rootDir>/src/lib/__mocks__/supabaseClient.js',
    '<rootDir>/src/lib/monitoring.js': '<rootDir>/src/lib/__mocks__/monitoring.js',
    '^.+[\\\\/]lib[\\\\/]monitoring(\\.js)?$': '<rootDir>/src/lib/__mocks__/monitoring.js',
    '^@shared/(.*)$': '<rootDir>/src/shared/$1'
  },

  setupFiles: ['<rootDir>/jest.setup.js'],

  verbose: true
}
