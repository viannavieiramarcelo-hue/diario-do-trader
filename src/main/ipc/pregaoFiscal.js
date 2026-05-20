import { ipcMain } from 'electron'
import { ipcResponse } from '../utils/dbHelpers.js'
import {
  getAllPregaoFiscal,
  getPregaoFiscal,
  recalculatePregaoFiscal,
  setPregaoFiscalManual,
  resetPregaoFiscalToAuto
} from '../services/pregaoFiscalService.js'

export function registerPregaoFiscalHandlers() {
  ipcMain.handle('pregao-fiscal-get-all', async () => {
    return ipcResponse(
      (async () => ({ data: await getAllPregaoFiscal() }))()
    )
  })

  ipcMain.handle('pregao-fiscal-get', async (_, dateKey) => {
    return ipcResponse(
      (async () => ({ data: await getPregaoFiscal(dateKey) }))()
    )
  })

  ipcMain.handle('pregao-fiscal-recalculate', async (_, dateKey) => {
    return ipcResponse(
      (async () => ({ data: await recalculatePregaoFiscal(dateKey) }))()
    )
  })

  ipcMain.handle('pregao-fiscal-set-manual', async (_, payload) => {
    const { dateKey, irrfRetido } = payload ?? {}
    if (!dateKey) {
      return { success: false, message: 'Data do pregão inválida.' }
    }
    return ipcResponse(
      (async () => ({ data: await setPregaoFiscalManual(dateKey, irrfRetido) }))()
    )
  })

  ipcMain.handle('pregao-fiscal-reset-auto', async (_, dateKey) => {
    return ipcResponse(
      (async () => ({ data: await resetPregaoFiscalToAuto(dateKey) }))()
    )
  })
}
