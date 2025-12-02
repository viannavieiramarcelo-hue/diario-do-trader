/**
 * Configuração do Babel para Jest
 *
 * Permite que o Jest compreenda módulos ES6 (import/export)
 * e execute os testes corretamente.
 */
module.exports = {
  presets: [
    [
      '@babel/preset-env',
      {
        targets: {
          node: 'current'
        }
      }
    ],
    ['@babel/preset-react', { runtime: 'automatic' }]
  ]
}
