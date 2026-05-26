/**
 * Export de backup JSON no runtime web (trades + preferências).
 */

import {
  buildWebBackupFilename,
  buildWebBackupPayload
} from '@shared/backup/webExportCore.js'

import { downloadJsonFile } from '../utils/downloadFile.js'
import { getAll, getProfile } from './settingsService.js'
import { getTrades } from './tradesService.js'

/**
 * Exporta trades e settings da conta logada para download JSON.
 * @returns {Promise<{ success: boolean, filename?: string, path?: string, tradeCount?: number, error?: string }>}
 */
export async function exportWebBackupJson() {
  const [tradesRes, settingsRes, profileRes] = await Promise.all([
    getTrades(),
    getAll(),
    getProfile()
  ])

  if (!tradesRes?.success) {
    return {
      success: false,
      error: tradesRes?.message || 'Falha ao carregar operações.'
    }
  }

  if (!settingsRes?.success) {
    return {
      success: false,
      error: settingsRes?.message || 'Falha ao carregar preferências.'
    }
  }

  const trades = tradesRes.data ?? []
  const settings = settingsRes.data ?? {}
  const profileEmail = profileRes?.success ? profileRes.data?.email ?? null : null

  const payload = buildWebBackupPayload({
    trades,
    settings,
    profileEmail
  })

  const filename = buildWebBackupFilename()
  downloadJsonFile(filename, payload)

  return {
    success: true,
    filename,
    path: filename,
    tradeCount: trades.length
  }
}
