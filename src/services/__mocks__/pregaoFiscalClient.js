/** Mock Jest — pregão fiscal sem carregar runtime/import.meta. */

const ok = (data = null) => Promise.resolve({ success: true, data })
const emptyList = () => Promise.resolve({ success: true, data: [] })

export const getAllPregaoFiscal = jest.fn(emptyList)
export const setPregaoFiscalManual = jest.fn(ok)
export const setPregaoFiscalCustos = jest.fn(ok)
export const resetPregaoFiscalAuto = jest.fn(ok)
