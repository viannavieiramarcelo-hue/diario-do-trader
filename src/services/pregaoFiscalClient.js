/**
 * Facade pregão fiscal via Supabase.
 */

import { pregaoFiscalService } from './pregaoFiscalService.js'

export const pregaoFiscalClient = pregaoFiscalService

export const getAllPregaoFiscal = (...args) => pregaoFiscalClient.getAll(...args)
export const getPregaoFiscal = (...args) => pregaoFiscalClient.get(...args)
export const recalculatePregaoFiscal = (...args) => pregaoFiscalClient.recalculate(...args)
export const setPregaoFiscalManual = (...args) => pregaoFiscalClient.setManual(...args)
export const resetPregaoFiscalAuto = (...args) => pregaoFiscalClient.resetAuto(...args)
