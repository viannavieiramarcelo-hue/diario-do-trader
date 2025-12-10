/**
 * IPC Handlers for Fiscal/DARF System
 * Handles DARF payment CRUD operations
 */

import { ipcMain } from 'electron'
import { ipcResponse, dbRun, dbGet, dbAll } from '../utils/dbHelpers.js'
import logger from '../logger.js'

/**
 * Registers all fiscal-related IPC handlers
 * Call this function during app initialization
 */
export function registerFiscalHandlers() {
  // ========================================================================
  // GET ALL DARF PAYMENTS
  // ========================================================================
  ipcMain.handle('darf-get-all', async () => {
    return ipcResponse(
      (async () => {
        const payments = await dbAll(
          'SELECT * FROM darf_payments ORDER BY month_key DESC, tipo ASC',
          []
        )
        return { data: payments }
      })()
    )
  })

  // ========================================================================
  // GET DARF PAYMENT BY MONTH AND TYPE
  // ========================================================================
  ipcMain.handle('darf-get', async (_, { monthKey, tipo }) => {
    return ipcResponse(
      (async () => {
        const payment = await dbGet(
          'SELECT * FROM darf_payments WHERE month_key = ? AND tipo = ?',
          [monthKey, tipo]
        )
        return { data: payment }
      })()
    )
  })

  // ========================================================================
  // GET DARF PAYMENTS BY YEAR
  // ========================================================================
  ipcMain.handle('darf-get-by-year', async (_, year) => {
    return ipcResponse(
      (async () => {
        const payments = await dbAll(
          'SELECT * FROM darf_payments WHERE month_key LIKE ? ORDER BY month_key ASC',
          [`${year}-%`]
        )
        return { data: payments }
      })()
    )
  })

  // ========================================================================
  // GET PENDING DARF PAYMENTS
  // ========================================================================
  ipcMain.handle('darf-get-pending', async () => {
    return ipcResponse(
      (async () => {
        const payments = await dbAll(
          `SELECT * FROM darf_payments 
           WHERE status IN ('PENDENTE', 'ATRASADO') 
           ORDER BY data_vencimento ASC`,
          []
        )
        return { data: payments }
      })()
    )
  })

  // ========================================================================
  // CREATE OR UPDATE DARF PAYMENT (UPSERT)
  // ========================================================================
  ipcMain.handle('darf-save', async (_, paymentData) => {
    return ipcResponse(
      (async () => {
        const {
          monthKey,
          tipo,
          valorEsperado,
          valorPago,
          dataVencimento,
          dataPagamento,
          status,
          observacoes
        } = paymentData

        // Validate required fields
        if (!monthKey || !tipo || valorEsperado === undefined || !dataVencimento) {
          throw { message: 'Campos obrigatórios: monthKey, tipo, valorEsperado, dataVencimento' }
        }

        // Validate tipo
        if (!['DAY_TRADE', 'SWING_TRADE'].includes(tipo)) {
          throw { message: 'Tipo deve ser DAY_TRADE ou SWING_TRADE' }
        }

        // Check if record exists
        const existing = await dbGet(
          'SELECT id FROM darf_payments WHERE month_key = ? AND tipo = ?',
          [monthKey, tipo]
        )

        let result
        if (existing) {
          // Update existing record
          result = await dbRun(
            `UPDATE darf_payments SET
              valor_esperado = ?,
              valor_pago = ?,
              data_vencimento = ?,
              data_pagamento = ?,
              status = ?,
              observacoes = ?
            WHERE month_key = ? AND tipo = ?`,
            [
              valorEsperado,
              valorPago || null,
              dataVencimento,
              dataPagamento || null,
              status || 'PENDENTE',
              observacoes || null,
              monthKey,
              tipo
            ]
          )
          logger.info(`DARF payment updated: ${monthKey} ${tipo}`)
        } else {
          // Insert new record
          result = await dbRun(
            `INSERT INTO darf_payments 
              (month_key, tipo, valor_esperado, valor_pago, data_vencimento, data_pagamento, status, observacoes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              monthKey,
              tipo,
              valorEsperado,
              valorPago || null,
              dataVencimento,
              dataPagamento || null,
              status || 'PENDENTE',
              observacoes || null
            ]
          )
          logger.info(`DARF payment created: ${monthKey} ${tipo}`)
        }

        return { id: result.lastID || existing?.id }
      })()
    )
  })

  // ========================================================================
  // MARK DARF AS PAID
  // ========================================================================
  ipcMain.handle('darf-mark-paid', async (_, { monthKey, tipo, valorPago, dataPagamento }) => {
    return ipcResponse(
      (async () => {
        const result = await dbRun(
          `UPDATE darf_payments SET
            valor_pago = ?,
            data_pagamento = ?,
            status = 'PAGO'
          WHERE month_key = ? AND tipo = ?`,
          [valorPago, dataPagamento, monthKey, tipo]
        )

        if (result.changes === 0) {
          throw { message: 'Registro DARF não encontrado' }
        }

        logger.info(`DARF marked as paid: ${monthKey} ${tipo}`)
        return { changes: result.changes }
      })()
    )
  })

  // ========================================================================
  // UPDATE OVERDUE STATUS
  // ========================================================================
  ipcMain.handle('darf-update-overdue', async () => {
    return ipcResponse(
      (async () => {
        const today = new Date().toISOString().split('T')[0]

        const result = await dbRun(
          `UPDATE darf_payments SET status = 'ATRASADO'
           WHERE status = 'PENDENTE' AND data_vencimento < ?`,
          [today]
        )

        logger.info(`Updated ${result.changes} overdue DARF payments`)
        return { updated: result.changes }
      })()
    )
  })

  // ========================================================================
  // DELETE DARF PAYMENT
  // ========================================================================
  ipcMain.handle('darf-delete', async (_, { monthKey, tipo }) => {
    return ipcResponse(
      (async () => {
        const result = await dbRun(
          'DELETE FROM darf_payments WHERE month_key = ? AND tipo = ?',
          [monthKey, tipo]
        )

        if (result.changes === 0) {
          throw { message: 'Registro DARF não encontrado' }
        }

        logger.info(`DARF payment deleted: ${monthKey} ${tipo}`)
        return { deleted: true }
      })()
    )
  })

  // ========================================================================
  // GET DARF SUMMARY BY YEAR
  // ========================================================================
  ipcMain.handle('darf-summary', async (_, year) => {
    return ipcResponse(
      (async () => {
        const summary = await dbGet(
          `SELECT 
            COUNT(*) as total,
            SUM(CASE WHEN status = 'PAGO' THEN 1 ELSE 0 END) as pagos,
            SUM(CASE WHEN status = 'PENDENTE' THEN 1 ELSE 0 END) as pendentes,
            SUM(CASE WHEN status = 'ATRASADO' THEN 1 ELSE 0 END) as atrasados,
            SUM(valor_esperado) as totalEsperado,
            SUM(COALESCE(valor_pago, 0)) as totalPago
          FROM darf_payments
          WHERE month_key LIKE ?`,
          [`${year}-%`]
        )
        return { data: summary }
      })()
    )
  })
}
