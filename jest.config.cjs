/**
 * Configuração do Jest para aplicação Electron + React
 *
 * Define ambiente de teste, transformadores, cobertura de código
 * e padrões de arquivos a serem testados.
 */
module.exports = {
  // Ambiente de teste - jsdom para componentes React
  testEnvironment: 'jsdom',

  // Extensões de arquivo reconhecidas
  moduleFileExtensions: ['js', 'jsx'],

  // Transformação de arquivos com Babel
  transform: {
    '^.+\\.(js|jsx)$': 'babel-jest'
  },

  // Padrões de arquivos de teste
  testMatch: ['**/__tests__/**/*.test.js', '**/__tests__/**/*.test.jsx', '**/*.test.js'],

  // Cobertura de código
  collectCoverageFrom: [
    'src/renderer/src/utils/**/*.js',
    'src/renderer/src/components/**/*.jsx',
    '!src/renderer/src/components/**/*.test.jsx',
    '!src/renderer/src/utils/**/*.test.js',
    '!**/node_modules/**'
  ],

  // Limite mínimo de cobertura
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80
    }
  },

  // Diretório de saída da cobertura
  coverageDirectory: 'coverage',

  // Reporter de cobertura
  coverageReporters: ['text', 'lcov', 'html'],

  // Limpa mocks automaticamente entre testes
  clearMocks: true,

  // Mock de módulos CSS e assets
  moduleNameMapper: {
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
    '^.*/utils/logger$': '<rootDir>/src/renderer/src/utils/__mocks__/logger.js',
    '<rootDir>/src/renderer/src/services/apiClient.js':
      '<rootDir>/src/renderer/src/services/__mocks__/apiClient.js',
    '^.+/services/apiClient(\\.js)?$': '<rootDir>/src/renderer/src/services/__mocks__/apiClient.js',
    '<rootDir>/src/renderer/src/services/settingsClient.js':
      '<rootDir>/src/renderer/src/services/__mocks__/settingsClient.js',
    '^.+/services/settingsClient(\\.js)?$': '<rootDir>/src/renderer/src/services/__mocks__/settingsClient.js',
    '<rootDir>/src/renderer/src/services/fiscalClient.js':
      '<rootDir>/src/renderer/src/services/__mocks__/fiscalClient.js',
    '^.+/services/fiscalClient(\\.js)?$': '<rootDir>/src/renderer/src/services/__mocks__/fiscalClient.js',
    '<rootDir>/src/renderer/src/services/pregaoFiscalClient.js':
      '<rootDir>/src/renderer/src/services/__mocks__/pregaoFiscalClient.js',
    '^.+/services/pregaoFiscalClient(\\.js)?$':
      '<rootDir>/src/renderer/src/services/__mocks__/pregaoFiscalClient.js',
    '<rootDir>/src/renderer/src/services/mediaService.js':
      '<rootDir>/src/renderer/src/services/__mocks__/mediaService.js',
    '^.+/services/mediaService(\\.js)?$': '<rootDir>/src/renderer/src/services/__mocks__/mediaService.js',
    '<rootDir>/src/renderer/src/services/mediaClient.js':
      '<rootDir>/src/renderer/src/services/__mocks__/mediaClient.js',
    '^.+/services/mediaClient(\\.js)?$': '<rootDir>/src/renderer/src/services/__mocks__/mediaClient.js',
    '<rootDir>/src/renderer/src/services/importClient.js':
      '<rootDir>/src/renderer/src/services/__mocks__/importClient.js',
    '^.+/services/importClient(\\.js)?$': '<rootDir>/src/renderer/src/services/__mocks__/importClient.js',
    '<rootDir>/src/renderer/src/services/importService.js':
      '<rootDir>/src/renderer/src/services/__mocks__/importService.js',
    '^.+/services/importService(\\.js)?$': '<rootDir>/src/renderer/src/services/__mocks__/importService.js',
    '<rootDir>/src/renderer/src/services/atlasClient.js':
      '<rootDir>/src/renderer/src/services/__mocks__/atlasClient.js',
    '^.+/services/atlasClient(\\.js)?$': '<rootDir>/src/renderer/src/services/__mocks__/atlasClient.js',
    '<rootDir>/src/renderer/src/services/atlasService.js':
      '<rootDir>/src/renderer/src/services/__mocks__/atlasService.js',
    '^.+/services/atlasService(\\.js)?$': '<rootDir>/src/renderer/src/services/__mocks__/atlasService.js',
    '<rootDir>/src/renderer/src/lib/supabaseClient.js':
      '<rootDir>/src/renderer/src/lib/__mocks__/supabaseClient.js',
    '^.+/lib/supabaseClient(\\.js)?$': '<rootDir>/src/renderer/src/lib/__mocks__/supabaseClient.js',
    '^@shared/(.*)$': '<rootDir>/src/shared/$1'
  },

  // Setup files after environment
  setupFiles: ['<rootDir>/jest.setup.js'],

  // Verbose output
  verbose: true
}
