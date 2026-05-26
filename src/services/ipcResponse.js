/** Helpers de resposta alinhados ao formato IPC (`ipcResponse` no main process). */
export const ok = (data = null) => Promise.resolve({ success: true, data })

export const emptyList = () => Promise.resolve({ success: true, data: [] })

export const fail = (message, errors = null) =>
  Promise.resolve({ success: false, message, errors })
