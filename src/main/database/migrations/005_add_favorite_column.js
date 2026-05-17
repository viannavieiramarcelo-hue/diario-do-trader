/**
 * Migration 005: Adicionar coluna Favorite
 *
 * Adiciona a coluna is_favorite na tabela trades.
 *
 * @migration
 * @version 5
 */

export default {
  version: 5,
  name: 'add_favorite_column',

  up: `
    ALTER TABLE trades ADD COLUMN is_favorite INTEGER DEFAULT 0;
  `,

  down: `
    ALTER TABLE trades DROP COLUMN is_favorite;
  `
}
