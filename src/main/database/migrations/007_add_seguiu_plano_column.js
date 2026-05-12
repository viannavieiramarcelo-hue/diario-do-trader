/**
 * Migration 007: Adicionar coluna seguiu_plano
 *
 * Adiciona a coluna seguiu_plano na tabela trades.
 * Valores: NULL (não informado), 1 (sim), 0 (não)
 *
 * @migration
 * @version 7
 */

export default {
  version: 7,
  name: 'add_seguiu_plano_column',

  up: `
    ALTER TABLE trades ADD COLUMN seguiu_plano INTEGER DEFAULT NULL;
  `,

  down: `
    ALTER TABLE trades DROP COLUMN seguiu_plano;
  `
}
