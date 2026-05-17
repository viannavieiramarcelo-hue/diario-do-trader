import { useContext } from 'react'
import { TradesContext } from '../contexts/tradesContext'

export function useTrades() {
  const ctx = useContext(TradesContext)
  if (!ctx) {
    throw new Error('useTrades deve ser usado dentro de TradesProvider')
  }
  return ctx
}
