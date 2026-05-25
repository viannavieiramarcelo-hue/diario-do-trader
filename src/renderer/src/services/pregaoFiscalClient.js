/**
 * Facade pregão fiscal — Electron (IPC) ou Supabase (web).
 */

import { electronAdapter } from './electronAdapter.js'
import { isWebRuntime } from './runtime.js'
import { pregaoFiscalService } from './pregaoFiscalService.js'

function resolvePregaoFiscalApi() {
  if (isWebRuntime()) {
    return pregaoFiscalService
  }

  return {
    getAll: () => electronAdapter.pregaoFiscal.getAll(),
    get: (dateKey) => electronAdapter.pregaoFiscal.get(dateKey),
    recalculate: (dateKey) => electronAdapter.pregaoFiscal.recalculate(dateKey),
    setManual: (dateKey, irrfRetido) => electronAdapter.pregaoFiscal.setManual(dateKey, irrfRetido),
    resetAuto: (dateKey) => electronAdapter.pregaoFiscal.resetAuto(dateKey)
  }
}

export const pregaoFiscalClient = resolvePregaoFiscalApi()

export const getAllPregaoFiscal = (...args) => pregaoFiscalClient.getAll(...args)
export const getPregaoFiscal = (...args) => pregaoFiscalClient.get(...args)
export const recalculatePregaoFiscal = (...args) => pregaoFiscalClient.recalculate(...args)
export const setPregaoFiscalManual = (...args) => pregaoFiscalClient.setManual(...args)
export const resetPregaoFiscalAuto = (...args) => pregaoFiscalClient.resetAuto(...args)
