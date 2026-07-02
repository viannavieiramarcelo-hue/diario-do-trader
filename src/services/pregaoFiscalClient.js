/**
 * Facade pregão fiscal via Supabase.
 */

import { pregaoFiscalService } from './pregaoFiscalService.js'

export const getAllPregaoFiscal = (...args) => pregaoFiscalService.getAll(...args)
export const setPregaoFiscalManual = (...args) => pregaoFiscalService.setManual(...args)
export const setPregaoFiscalCustos = (...args) => pregaoFiscalService.setCustos(...args)
export const resetPregaoFiscalAuto = (...args) => pregaoFiscalService.resetAuto(...args)
