/** Mock Jest — DARF sem carregar runtime/import.meta. */

export const getDarfPaymentsByYear = jest.fn().mockResolvedValue({ success: true, data: [] })
export const saveDarfPayment = jest.fn().mockResolvedValue({ success: true, data: { id: 'mock' } })
