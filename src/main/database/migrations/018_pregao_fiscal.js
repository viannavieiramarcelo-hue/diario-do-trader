/**
 * Migration 018: IRRF consolidado por pregão (dia).
 */

export default {
  version: 18,
  name: 'pregao_fiscal',

  up: `
    CREATE TABLE IF NOT EXISTS pregao_fiscal (
      date_key TEXT PRIMARY KEY,
      irrf_retido REAL NOT NULL DEFAULT 0,
      liquido_fiscal_dia REAL NOT NULL DEFAULT 0,
      irrf_manual_override INTEGER NOT NULL DEFAULT 0,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `,

  down: `
    DROP TABLE IF EXISTS pregao_fiscal;
  `
}
