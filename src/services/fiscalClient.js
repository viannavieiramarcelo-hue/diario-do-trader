/**
 * Facade fiscal (DARF) via Supabase.
 */

import { fiscalService } from './fiscalService.js'

export const getDarfPaymentsByYear = (...args) => fiscalService.getByYear(...args)
export const saveDarfPayment = (...args) => fiscalService.save(...args)
