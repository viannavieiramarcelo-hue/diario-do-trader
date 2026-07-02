/**
 * Persistência do histórico de revisões ATLAS.
 *
 * Usa o KV `user_preferences` (JSONB) já coberto por RLS — sem nova tabela.
 * O histórico é um array limitado (mais recente primeiro); ver reportHistory.js.
 */

import { getSetting, setSetting } from './settingsClient'
import {
  ATLAS_REPORT_HISTORY_KEY,
  createReportEntry,
  normalizeReportHistory,
  prependReportEntry,
  removeReportEntry
} from '@shared/atlas/reportHistory.js'

async function loadHistory() {
  const res = await getSetting(ATLAS_REPORT_HISTORY_KEY)
  if (!res?.success) {
    throw new Error(res?.message || 'Falha ao carregar histórico de revisões.')
  }
  return normalizeReportHistory(res.data)
}

async function persistHistory(history) {
  const res = await setSetting(ATLAS_REPORT_HISTORY_KEY, history)
  if (!res?.success) {
    throw new Error(res?.message || 'Falha ao salvar histórico de revisões.')
  }
  return history
}

/** @returns {Promise<{success: boolean, data: Array<object>, message?: string}>} */
export async function listAtlasReports() {
  try {
    return { success: true, data: await loadHistory() }
  } catch (err) {
    return { success: false, data: [], message: err?.message }
  }
}

/**
 * Salva uma revisão recém-gerada no topo do histórico.
 * @param {object} report
 * @param {{ totalTrades?: number, windowLabel?: string }} [meta]
 * @returns {Promise<{success: boolean, data: {entry: object, history: Array<object>}|null, message?: string}>}
 */
export async function saveAtlasReport(report, meta = {}) {
  try {
    const entry = createReportEntry(report, meta)
    const history = prependReportEntry(await loadHistory(), entry)
    await persistHistory(history)
    return { success: true, data: { entry, history } }
  } catch (err) {
    return { success: false, data: null, message: err?.message }
  }
}

/**
 * Remove uma revisão do histórico.
 * @param {string} id
 * @returns {Promise<{success: boolean, data: Array<object>|null, message?: string}>}
 */
export async function deleteAtlasReport(id) {
  try {
    const history = removeReportEntry(await loadHistory(), id)
    await persistHistory(history)
    return { success: true, data: history }
  } catch (err) {
    return { success: false, data: null, message: err?.message }
  }
}
