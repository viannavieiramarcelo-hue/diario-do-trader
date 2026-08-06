/**
 * @jest-environment jsdom
 */

import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'

import TradeCard from '../TradeCard'

jest.mock('../TradeQuickComplete', () => {
  function MockQuickComplete() {
    return <div data-testid="quick-complete">quick</div>
  }
  return MockQuickComplete
})

const incompleteTrade = {
  id: '22222222-2222-4222-8222-222222222222',
  ativo: 'WDOFUT',
  tipo_operacao: 'Venda',
  setup: null,
  contexto_mercado: null,
  estado_emocional: null,
  seguiu_plano: null,
  preco_entrada: 5500,
  preco_saida: 5490,
  qtd_contratos: 1,
  valor_tick: 10,
  datetime_entrada: '2026-08-06 11:00:00',
  datetime_saida: '2026-08-06 11:10:00',
  is_favorite: false
}

describe('TradeCard — caminho rápido', () => {
  it('expande o painel ao clicar em Completar em 10s', () => {
    render(<TradeCard trade={incompleteTrade} onEdit={jest.fn()} onOpen={jest.fn()} />)

    expect(screen.queryByTestId('quick-complete')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Completar em 10s/i }))
    expect(screen.getByTestId('quick-complete')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Recolher/i })).toBeInTheDocument()
  })

  it('não oferece caminho rápido em modo seleção', () => {
    render(
      <TradeCard
        trade={incompleteTrade}
        selectionMode
        isSelected={false}
        onToggleSelect={jest.fn()}
      />
    )

    expect(screen.queryByRole('button', { name: /Completar em 10s/i })).not.toBeInTheDocument()
  })

  it('mantém Completar em 10s e oculta Diário completo no modo drawdown', () => {
    render(
      <TradeCard
        trade={incompleteTrade}
        onEdit={jest.fn()}
        onOpen={jest.fn()}
        drawdownMode
      />
    )

    expect(screen.getByRole('button', { name: /Completar em 10s/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Diário completo/i })).not.toBeInTheDocument()
  })
})
