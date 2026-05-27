/**
 * Configuração do Jest para aplicação React (web).
 *
 * Serviços em src/services/* são substituídos por __mocks__ correspondentes
 * (facades + supabaseAdapter), evitando Supabase/import.meta nos testes.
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
    'src/utils/**/*.js',
    'src/components/**/*.jsx',
    '!src/components/**/*.test.jsx',
    '!src/utils/**/*.test.js',
    '!**/node_modules/**'
  ],

  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80
    }
  },

  coverageDirectory: 'coverage',

  coverageReporters: ['text', 'lcov', 'html'],

  clearMocks: true,

  moduleNameMapper: {
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
    '^.+\\?worker$': '<rootDir>/src/workers/__mocks__/statsWorker.js',
    '^.*/utils/logger$': '<rootDir>/src/utils/__mocks__/logger.js',
    ...mockService('apiClient'),
    ...mockService('supabaseAdapter'),
    ...mockService('tradesClient'),
    ...mockService('tradesService', 'tradesClient'),
    ...mockService('backupService'),
    ...mockService('settingsClient'),
    ...mockService('settingsService', 'settingsClient'),
    ...mockService('fiscalClient'),
    ...mockService('fiscalService', 'fiscalClient'),
    ...mockService('pregaoFiscalClient'),
    ...mockService('pregaoFiscalService', 'pregaoFiscalClient'),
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
