/** Mock Jest — DARF sem carregar runtime/import.meta. */

export const getAllDarfPayments = jest.fn().mockResolvedValue({ success: true, data: [] })
export const getDarfPayment = jest.fn().mockResolvedValue({ success: true, data: null })
export const getDarfPaymentsByYear = jest.fn().mockResolvedValue({ success: true, data: [] })
export const getPendingDarfPayments = jest.fn().mockResolvedValue({ success: true, data: [] })
export const saveDarfPayment = jest.fn().mockResolvedValue({ success: true, data: { id: 'mock' } })
export const markDarfPaid = jest.fn().mockResolvedValue({ success: true, data: { changes: 1 } })
export const updateOverdueDarfPayments = jest.fn().mockResolvedValue({ success: true, data: { updated: 0 } })
export const deleteDarfPayment = jest.fn().mockResolvedValue({ success: true, data: { deleted: true } })
export const getDarfSummary = jest.fn().mockResolvedValue({ success: true, data: {} })

export const fiscalClient = {
  getAll: getAllDarfPayments,
  get: getDarfPayment,
  getByYear: getDarfPaymentsByYear,
  getPending: getPendingDarfPayments,
  save: saveDarfPayment,
  markPaid: markDarfPaid,
  updateOverdue: updateOverdueDarfPayments,
  delete: deleteDarfPayment,
  summary: getDarfSummary
}

export const fiscalService = fiscalClient
