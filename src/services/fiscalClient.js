/**
 * Facade fiscal (DARF) via Supabase.
 */

import { fiscalService } from './fiscalService.js'

export const fiscalClient = fiscalService

export const getAllDarfPayments = (...args) => fiscalClient.getAll(...args)
export const getDarfPayment = (...args) => fiscalClient.get(...args)
export const getDarfPaymentsByYear = (...args) => fiscalClient.getByYear(...args)
export const getPendingDarfPayments = (...args) => fiscalClient.getPending(...args)
export const saveDarfPayment = (...args) => fiscalClient.save(...args)
export const markDarfPaid = (...args) => fiscalClient.markPaid(...args)
export const updateOverdueDarfPayments = (...args) => fiscalClient.updateOverdue(...args)
export const deleteDarfPayment = (...args) => fiscalClient.delete(...args)
export const getDarfSummary = (...args) => fiscalClient.summary(...args)
