/**
 * Assinatura leve para invalidar cache quando a lista de trades muda.
 */

export function buildTradesSignature(trades = []) {
  if (!trades.length) return '0'

  const first = trades[0]
  const last = trades[trades.length - 1]
  const step = Math.max(1, Math.floor(trades.length / 16))
  let hash = trades.length

  for (let i = 0; i < trades.length; i += step) {
    const trade = trades[i]
    hash ^= String(trade.id ?? '').length
    hash ^= String(trade.updated_at ?? trade.datetime_entrada ?? '').length
  }

  return `${trades.length}:${first?.id ?? ''}:${last?.id ?? ''}:${hash}`
}
