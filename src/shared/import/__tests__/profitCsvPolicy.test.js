/**
 * @jest-environment node
 */

import { validateTrade } from '../../validation/tradeValidator'
import { prepareProfitCsvTradesForInsert } from '../profitCsvBulk'
import {
  chunkArray,
  formatProfitCsvImportLimitMessage,
  PROFIT_CSV_INSERT_BATCH_SIZE,
  PROFIT_CSV_MAX_IMPORT_ROWS,
  PROFIT_CSV_PARTIAL_ERROR_POLICY
} from '../profitCsvPolicy'

function makeValidTrade(overrides = {}) {
  return {
    ativo: 'WINJ26',
    tipo_operacao: 'Compra',
    preco_entrada: 100,
    preco_saida: 102,
    preco_stop: 99,
    qtd_contratos: 1,
    valor_tick: 1,
    datetime_entrada: '2026-01-15 10:00:00',
    datetime_saida: '2026-01-15 11:00:00',
    _meta: { lineNumber: 1 },
    ...overrides
  }
}

describe('profitCsvPolicy', () => {
  it('define limite de importação em 500 linhas', () => {
    expect(PROFIT_CSV_MAX_IMPORT_ROWS).toBe(500)
    expect(PROFIT_CSV_INSERT_BATCH_SIZE).toBe(50)
  })

  it('chunkArray divide em lotes do tamanho configurado', () => {
    const items = Array.from({ length: 125 }, (_, i) => i)
    const chunks = chunkArray(items, 50)

    expect(chunks).toHaveLength(3)
    expect(chunks[0]).toHaveLength(50)
    expect(chunks[1]).toHaveLength(50)
    expect(chunks[2]).toHaveLength(25)
  })

  it('formatProfitCsvImportLimitMessage inclui contagem e limite', () => {
    const msg = formatProfitCsvImportLimitMessage(600)
    expect(msg).toContain('600')
    expect(msg).toContain('500')
  })

  it('documenta política de erro parcial', () => {
    expect(PROFIT_CSV_PARTIAL_ERROR_POLICY).toMatch(/parcial/i)
    expect(PROFIT_CSV_PARTIAL_ERROR_POLICY).toMatch(/lote/i)
  })
})

describe('prepareProfitCsvTradesForInsert', () => {
  it('separa linhas válidas e inválidas sem abortar o lote', () => {
    const valid = makeValidTrade({ _meta: { lineNumber: 1 } })
    const invalid = makeValidTrade({
      ativo: '',
      _meta: { lineNumber: 2 }
    })

    const { prepared, failed } = prepareProfitCsvTradesForInsert([valid, invalid])

    expect(prepared).toHaveLength(1)
    expect(failed).toHaveLength(1)
    expect(failed[0].lineNumber).toBe(2)
    expect(validateTrade(prepared[0].sanitized).valid).toBe(true)
  })
})
