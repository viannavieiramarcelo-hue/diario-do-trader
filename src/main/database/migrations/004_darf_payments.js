/**
 * Migration 004: DARF Payments Table
 *
 * Creates table to store DARF payment records for fiscal control.
 * Tracks expected amounts, actual payments, due dates, and status.
 *
 * @migration
 * @version 4
 */

export default {
  version: 4,
  name: 'create_darf_payments_table',

  up: `
    -- Table for DARF payment tracking
    CREATE TABLE IF NOT EXISTS darf_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      month_key TEXT NOT NULL,           -- "YYYY-MM" format
      tipo TEXT NOT NULL,                -- "DAY_TRADE" or "SWING_TRADE"
      valor_esperado REAL NOT NULL,      -- Calculated DARF amount
      valor_pago REAL,                   -- Actually paid amount
      data_vencimento TEXT NOT NULL,     -- Due date "YYYY-MM-DD"
      data_pagamento TEXT,               -- Payment date "YYYY-MM-DD"
      status TEXT DEFAULT 'PENDENTE',    -- "PENDENTE", "PAGO", "ATRASADO"
      observacoes TEXT,                  -- Notes
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(month_key, tipo)            -- One record per month/type
    );

    -- Index for quick lookups by status
    CREATE INDEX IF NOT EXISTS idx_darf_payments_status
    ON darf_payments(status);

    -- Index for date range queries
    CREATE INDEX IF NOT EXISTS idx_darf_payments_month
    ON darf_payments(month_key);

    -- Trigger to auto-update updated_at
    CREATE TRIGGER IF NOT EXISTS update_darf_payments_timestamp
    AFTER UPDATE ON darf_payments
    FOR EACH ROW
    BEGIN
      UPDATE darf_payments SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;
  `,

  down: `
    DROP TRIGGER IF EXISTS update_darf_payments_timestamp;
    DROP INDEX IF EXISTS idx_darf_payments_status;
    DROP INDEX IF EXISTS idx_darf_payments_month;
    DROP TABLE IF EXISTS darf_payments;
  `
}
