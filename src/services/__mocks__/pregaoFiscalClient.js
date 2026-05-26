/** Mock Jest — pregão fiscal sem carregar runtime/import.meta. */

const ok = (data = null) => Promise.resolve({ success: true, data })
const emptyList = () => Promise.resolve({ success: true, data: [] })

export const getAllPregaoFiscal = jest.fn(emptyList)
export const getPregaoFiscal = jest.fn(() => ok(null))
export const recalculatePregaoFiscal = jest.fn(ok)
export const setPregaoFiscalManual = jest.fn(ok)
export const resetPregaoFiscalAuto = jest.fn(ok)

export const pregaoFiscalClient = {
  getAll: getAllPregaoFiscal,
  get: getPregaoFiscal,
  recalculate: recalculatePregaoFiscal,
  setManual: setPregaoFiscalManual,
  resetAuto: resetPregaoFiscalAuto
}

export const pregaoFiscalService = pregaoFiscalClient
