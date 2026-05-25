/**
 * Facade fiscal (DARF) — Electron (IPC) ou Supabase (web).
 */

import { electronAdapter } from './electronAdapter.js'
import { fiscalService } from './fiscalService.js'
import { isWebRuntime } from './runtime.js'

function resolveFiscalApi() {
  if (isWebRuntime()) {
    return fiscalService
  }

  return {
    getAll: () => electronAdapter.fiscal.getAll(),
    get: (monthKey, tipo) => electronAdapter.fiscal.get(monthKey, tipo),
    getByYear: (year) => electronAdapter.fiscal.getByYear(year),
    getPending: () => electronAdapter.fiscal.getPending(),
    save: (paymentData) => electronAdapter.fiscal.save(paymentData),
    markPaid: (monthKey, tipo, valorPago, dataPagamento) =>
      electronAdapter.fiscal.markPaid(monthKey, tipo, valorPago, dataPagamento),
    updateOverdue: () => electronAdapter.fiscal.updateOverdue(),
    delete: (monthKey, tipo) => electronAdapter.fiscal.delete(monthKey, tipo),
    summary: (year) => electronAdapter.fiscal.summary(year)
  }
}

export const fiscalClient = resolveFiscalApi()

export const getAllDarfPayments = (...args) => fiscalClient.getAll(...args)
export const getDarfPayment = (...args) => fiscalClient.get(...args)
export const getDarfPaymentsByYear = (...args) => fiscalClient.getByYear(...args)
export const getPendingDarfPayments = (...args) => fiscalClient.getPending(...args)
export const saveDarfPayment = (...args) => fiscalClient.save(...args)
export const markDarfPaid = (...args) => fiscalClient.markPaid(...args)
export const updateOverdueDarfPayments = (...args) => fiscalClient.updateOverdue(...args)
export const deleteDarfPayment = (...args) => fiscalClient.delete(...args)
export const getDarfSummary = (...args) => fiscalClient.summary(...args)
