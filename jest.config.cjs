/**
 * Configuração do Jest para aplicação Electron + React
 *
 * Define ambiente de teste, transformadores, cobertura de código
 * e padrões de arquivos a serem testados.
 */
module.exports = {
  // Ambiente de teste Node.js
  testEnvironment: 'node',

  // Extensões de arquivo reconhecidas
  moduleFileExtensions: ['js', 'jsx'],

  // Transformação de arquivos com Babel
  transform: {
    '^.+\\.(js|jsx)$': 'babel-jest'
  },

  // Padrões de arquivos de teste
  testMatch: ['**/__tests__/**/*.test.js', '**/*.test.js'],

  // Cobertura de código
  collectCoverageFrom: [
    'src/renderer/src/utils/**/*.js',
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

  // Verbose output
  verbose: true
}
