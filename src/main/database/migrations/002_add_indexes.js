/**
 * Migration 002: Índices de Performance
 *
 * Adiciona índices para otimizar queries mais comuns:
 * - Busca por ativo
 * - Filtro por data de entrada
 * - Filtro por tipo de operação
 * - Ordenação por data
 *
 * @migration
 * @version 2
 */

export default {
  version: 2,
  name: 'add_performance_indexes',

  up: `
    -- Índice para busca rápida por ativo
    CREATE INDEX IF NOT EXISTS idx_trades_ativo 
    ON trades(ativo);
    
    -- Índice para filtro por data (queries de período)
    CREATE INDEX IF NOT EXISTS idx_trades_datetime_entrada 
    ON trades(datetime_entrada DESC);
    
    -- Índice para filtro por tipo de operação
    CREATE INDEX IF NOT EXISTS idx_trades_tipo_operacao 
    ON trades(tipo_operacao);
    
    -- Índice composto para queries de listagem principal
    CREATE INDEX IF NOT EXISTS idx_trades_list 
    ON trades(datetime_entrada DESC, ativo, tipo_operacao);
    
    -- Índice para busca por categoria
    CREATE INDEX IF NOT EXISTS idx_trades_categoria 
    ON trades(categoria);
  `,

  down: `
    DROP INDEX IF EXISTS idx_trades_ativo;
    DROP INDEX IF EXISTS idx_trades_datetime_entrada;
    DROP INDEX IF EXISTS idx_trades_tipo_operacao;
    DROP INDEX IF EXISTS idx_trades_list;
    DROP INDEX IF EXISTS idx_trades_categoria;
  `
}
