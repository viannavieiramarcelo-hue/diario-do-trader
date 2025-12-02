/**
 * Migration 001: Schema Inicial
 *
 * Cria a tabela trades com estrutura básica.
 * Esta é a migration de baseline que replica o schema atual.
 *
 * @migration
 * @version 1
 */

export default {
  version: 1,
  name: 'initial_schema',

  up: `
    CREATE TABLE IF NOT EXISTS trades (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      categoria TEXT,
      ativo TEXT NOT NULL,
      tipo_ativo TEXT,
      valor_tick REAL NOT NULL,
      qtd_contratos REAL NOT NULL,
      tipo_operacao TEXT NOT NULL,
      tipo_ordem TEXT,
      tempo_grafico TEXT,
      datetime_entrada TEXT NOT NULL,
      datetime_saida TEXT,
      preco_entrada REAL NOT NULL,
      preco_saida REAL,
      preco_alvo REAL,
      preco_stop REAL,
      custo_operacional REAL,
      irrf_descontado REAL,
      path_imagem TEXT,
      path_video TEXT,
      setup TEXT,
      contexto TEXT,
      execucao TEXT,
      aprendizado TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `,

  down: `
    DROP TABLE IF EXISTS trades;
  `
}
