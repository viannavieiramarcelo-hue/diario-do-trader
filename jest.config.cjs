/**

 * Configuração do Jest para aplicação React (web).

 *

 * Define ambiente de teste, transformadores, cobertura de código

 * e padrões de arquivos a serem testados.

 */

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

    '^.*/utils/logger$': '<rootDir>/src/utils/__mocks__/logger.js',

    '<rootDir>/src/services/apiClient.js': '<rootDir>/src/services/__mocks__/apiClient.js',

    '^.+/services/apiClient(\\.js)?$': '<rootDir>/src/services/__mocks__/apiClient.js',

    '<rootDir>/src/services/settingsClient.js': '<rootDir>/src/services/__mocks__/settingsClient.js',

    '^.+/services/settingsClient(\\.js)?$': '<rootDir>/src/services/__mocks__/settingsClient.js',

    '<rootDir>/src/services/fiscalClient.js': '<rootDir>/src/services/__mocks__/fiscalClient.js',

    '^.+/services/fiscalClient(\\.js)?$': '<rootDir>/src/services/__mocks__/fiscalClient.js',

    '<rootDir>/src/services/pregaoFiscalClient.js':

      '<rootDir>/src/services/__mocks__/pregaoFiscalClient.js',

    '^.+/services/pregaoFiscalClient(\\.js)?$': '<rootDir>/src/services/__mocks__/pregaoFiscalClient.js',

    '<rootDir>/src/services/mediaService.js': '<rootDir>/src/services/__mocks__/mediaService.js',

    '^.+/services/mediaService(\\.js)?$': '<rootDir>/src/services/__mocks__/mediaService.js',

    '<rootDir>/src/services/mediaClient.js': '<rootDir>/src/services/__mocks__/mediaClient.js',

    '^.+/services/mediaClient(\\.js)?$': '<rootDir>/src/services/__mocks__/mediaClient.js',

    '<rootDir>/src/services/importClient.js': '<rootDir>/src/services/__mocks__/importClient.js',

    '^.+/services/importClient(\\.js)?$': '<rootDir>/src/services/__mocks__/importClient.js',

    '<rootDir>/src/services/importService.js': '<rootDir>/src/services/__mocks__/importService.js',

    '^.+/services/importService(\\.js)?$': '<rootDir>/src/services/__mocks__/importService.js',

    '<rootDir>/src/services/atlasClient.js': '<rootDir>/src/services/__mocks__/atlasClient.js',

    '^.+/services/atlasClient(\\.js)?$': '<rootDir>/src/services/__mocks__/atlasClient.js',

    '<rootDir>/src/services/atlasService.js': '<rootDir>/src/services/__mocks__/atlasService.js',

    '^.+/services/atlasService(\\.js)?$': '<rootDir>/src/services/__mocks__/atlasService.js',

    '<rootDir>/src/lib/supabaseClient.js': '<rootDir>/src/lib/__mocks__/supabaseClient.js',

    '^.+/lib/supabaseClient(\\.js)?$': '<rootDir>/src/lib/__mocks__/supabaseClient.js',

    '^@shared/(.*)$': '<rootDir>/src/shared/$1'

  },



  setupFiles: ['<rootDir>/jest.setup.js'],



  verbose: true

}


