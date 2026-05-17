/**
 * Migration 009: Adicionar coluna nota_execucao
 *
 * Adiciona a coluna nota_execucao na tabela trades.
 * Valores: NULL (não informado), 1-5 (estrelas)
 *
 * @migration
 * @version 9
 */

export default {
  version: 9,
  name: 'add_nota_execucao_column',

  up: `
    ALTER TABLE trades ADD COLUMN nota_execucao INTEGER DEFAULT NULL;
  `,

  down: `
    ALTER TABLE trades DROP COLUMN nota_execucao;
  `
}
