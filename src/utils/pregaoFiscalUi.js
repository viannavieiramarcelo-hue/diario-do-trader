/**
 * Helpers de UI para pregão fiscal (DiaryPage / DayIrrfChip).
 */

/** Converte linhas do backend em mapa date_key → row. */
export function rowsToPregaoMap(rows) {
  const map = {}
  for (const row of rows ?? []) {
    if (row?.date_key) map[row.date_key] = row
  }
  return map
}

/** Normaliza retorno camelCase das mutações para formato snake_case da UI. */
export function mapMutationToPregaoRow(saved) {
  if (!saved?.dateKey) return null

  return {
    date_key: saved.dateKey,
    irrf_retido: saved.irrfRetido,
    liquido_fiscal_dia: saved.liquidoFiscalDia,
    irrf_manual_override: saved.isManual ? 1 : 0,
    custos_dia: saved.custosDia ?? 0
  }
}
