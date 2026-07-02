import {
  ATLAS_REPORT_HISTORY_LIMIT,
  createReportEntry,
  normalizeReportHistory,
  prependReportEntry,
  removeReportEntry
} from '../reportHistory.js'

const validReport = {
  title: 'Semana consistente',
  rating: 7,
  executive_summary: 'Resumo',
  strengths: [],
  weaknesses: [],
  psychological_feedback: '',
  action_plan: []
}

function makeEntry(overrides = {}) {
  return {
    id: 'entry-1',
    generated_at: '2026-07-01T12:00:00.000Z',
    total_trades: 10,
    window_label: null,
    report: validReport,
    ...overrides
  }
}

describe('reportHistory', () => {
  describe('normalizeReportHistory()', () => {
    test('retorna [] para valores não-array (null, objeto, string)', () => {
      expect(normalizeReportHistory(null)).toEqual([])
      expect(normalizeReportHistory(undefined)).toEqual([])
      expect(normalizeReportHistory({})).toEqual([])
      expect(normalizeReportHistory('lixo')).toEqual([])
    })

    test('filtra entradas corrompidas e mantém as válidas', () => {
      const valid = makeEntry()
      const result = normalizeReportHistory([
        valid,
        null,
        { id: 'sem-report', generated_at: '2026-07-01T12:00:00.000Z' },
        { report: validReport, generated_at: '2026-07-01T12:00:00.000Z' },
        'string'
      ])
      expect(result).toEqual([valid])
    })
  })

  describe('createReportEntry()', () => {
    test('gera id, timestamp e metadados', () => {
      const entry = createReportEntry(validReport, { totalTrades: 42 })
      expect(entry.id).toEqual(expect.any(String))
      expect(entry.id.length).toBeGreaterThan(0)
      expect(new Date(entry.generated_at).getTime()).not.toBeNaN()
      expect(entry.total_trades).toBe(42)
      expect(entry.report).toBe(validReport)
    })

    test('totalTrades inválido vira null', () => {
      expect(createReportEntry(validReport, {}).total_trades).toBeNull()
      expect(createReportEntry(validReport, { totalTrades: NaN }).total_trades).toBeNull()
    })
  })

  describe('prependReportEntry()', () => {
    test('insere no topo do histórico', () => {
      const older = makeEntry({ id: 'old' })
      const newer = makeEntry({ id: 'new' })
      const result = prependReportEntry([older], newer)
      expect(result.map((e) => e.id)).toEqual(['new', 'old'])
    })

    test('respeita o limite descartando as mais antigas', () => {
      const history = Array.from({ length: ATLAS_REPORT_HISTORY_LIMIT }, (_, i) =>
        makeEntry({ id: `e${i}` })
      )
      const entry = makeEntry({ id: 'newest' })
      const result = prependReportEntry(history, entry)
      expect(result).toHaveLength(ATLAS_REPORT_HISTORY_LIMIT)
      expect(result[0].id).toBe('newest')
      expect(result.at(-1).id).toBe(`e${ATLAS_REPORT_HISTORY_LIMIT - 2}`)
    })

    test('entrada inválida não é inserida', () => {
      const existing = makeEntry()
      expect(prependReportEntry([existing], null)).toEqual([existing])
      expect(prependReportEntry([existing], { id: 'x' })).toEqual([existing])
    })
  })

  describe('removeReportEntry()', () => {
    test('remove pelo id e preserva o restante', () => {
      const a = makeEntry({ id: 'a' })
      const b = makeEntry({ id: 'b' })
      expect(removeReportEntry([a, b], 'a')).toEqual([b])
      expect(removeReportEntry([a, b], 'inexistente')).toEqual([a, b])
    })
  })
})
