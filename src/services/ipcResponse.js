/** Helpers de resposta padronizados dos services web (`{ success, data | message }`). */
export const ok = (data = null) => Promise.resolve({ success: true, data })

export const emptyList = () => Promise.resolve({ success: true, data: [] })

export const fail = (message, errors = null) =>
  Promise.resolve({ success: false, message, errors })
