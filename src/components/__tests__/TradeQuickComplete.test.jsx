/**
 * @jest-environment jsdom
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'

import TradeQuickComplete from '../TradeQuickComplete'
import { useTrades } from '../../hooks/useTrades'
import { api } from '../../services/apiClient'

jest.mock('../../hooks/useTrades')
jest.mock('../Toast', () => ({
  useToast: () => ({
    error: jest.fn(),
    success: jest.fn(),
    info: jest.fn(),
    warning: jest.fn()
  })
}))

const incompleteTrade = {
  id: '11111111-1111-4111-8111-111111111111',
  ativo: 'WINFUT',
  tipo_operacao: 'Compra',
  setup: null,
  contexto_mercado: null,
  estado_emocional: null,
  seguiu_plano: null,
  preco_entrada: 120000,
  preco_saida: 120100,
  qtd_contratos: 1,
  valor_tick: 0.2,
  datetime_entrada: '2026-08-06 10:00:00',
  datetime_saida: '2026-08-06 10:05:00'
}

describe('TradeQuickComplete', () => {
  const patchTradeQualitative = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    useTrades.mockReturnValue({ patchTradeQualitative })
    api.getDistinctSetups.mockResolvedValue({
      success: true,
      data: [
        { value: 'ORB', count: 3 },
        { value: 'Pullback', count: 2 }
      ]
    })
    patchTradeQualitative.mockResolvedValue({
      success: true,
      data: { id: incompleteTrade.id, estado_emocional: 'Calmo' }
    })
  })

  it('renderiza os 4 campos do sinal comportamental', async () => {
    render(<TradeQuickComplete trade={incompleteTrade} />)

    expect(screen.getByText('Sinal comportamental')).toBeInTheDocument()
    expect(screen.getByText('0/4')).toBeInTheDocument()
    expect(screen.getByText('Setup')).toBeInTheDocument()
    expect(screen.getByText('Contexto de mercado')).toBeInTheDocument()
    expect(screen.getByText('Emoção')).toBeInTheDocument()
    expect(screen.getByText('Seguiu o plano?')).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'ORB' })).toBeInTheDocument()
    })
  })

  it('persiste emoção com um tap via patchTradeQualitative', async () => {
    render(<TradeQuickComplete trade={incompleteTrade} />)
    await waitFor(() => expect(screen.getByRole('button', { name: 'ORB' })).toBeInTheDocument())

    fireEvent.click(screen.getByRole('radio', { name: /Calmo/i }))

    await waitFor(() => {
      expect(patchTradeQualitative).toHaveBeenCalledWith(incompleteTrade.id, {
        estado_emocional: 'Calmo'
      })
    })
  })

  it('persiste contexto de mercado e plano', async () => {
    patchTradeQualitative.mockResolvedValue({ success: true, data: {} })
    render(<TradeQuickComplete trade={incompleteTrade} />)
    await waitFor(() => expect(screen.getByRole('button', { name: 'ORB' })).toBeInTheDocument())

    fireEvent.click(screen.getByRole('radio', { name: 'Lateral' }))
    await waitFor(() => {
      expect(patchTradeQualitative).toHaveBeenCalledWith(incompleteTrade.id, {
        contexto_mercado: 'Lateral'
      })
    })

    fireEvent.click(screen.getByRole('button', { name: /Sim/i }))
    await waitFor(() => {
      expect(patchTradeQualitative).toHaveBeenCalledWith(incompleteTrade.id, {
        seguiu_plano: 1
      })
    })
  })

  it('chama onOpenFull ao pedir diário completo', async () => {
    const onOpenFull = jest.fn()
    render(<TradeQuickComplete trade={incompleteTrade} onOpenFull={onOpenFull} />)
    await waitFor(() => expect(screen.getByRole('button', { name: 'ORB' })).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: /Abrir diário completo/i }))
    expect(onOpenFull).toHaveBeenCalledWith(incompleteTrade)
  })
})
