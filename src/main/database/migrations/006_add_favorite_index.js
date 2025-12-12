/**
 * Migration 006: Index para Favoritos
 *
 * Adiciona índice para a coluna is_favorite para otimizar
 * queries de filtro por favoritos.
 *
 * @migration
 * @version 6
 */

export default {
  version: 6,
  name: 'add_favorite_index',

  up: `
    -- Índice para filtro por favoritos
    CREATE INDEX IF NOT EXISTS idx_trades_is_favorite 
    ON trades(is_favorite);
    
    -- Índice composto para listagem de favoritos ordenados por data
    CREATE INDEX IF NOT EXISTS idx_trades_favorites_list 
    ON trades(is_favorite, datetime_entrada DESC);
  `,

  down: `
    DROP INDEX IF EXISTS idx_trades_is_favorite;
    DROP INDEX IF EXISTS idx_trades_favorites_list;
  `
}
