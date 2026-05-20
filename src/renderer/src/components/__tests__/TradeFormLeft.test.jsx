/* eslint-env jest */
/**
 * Testes Unitários para TradeFormLeft
 *
 * Testa o componente de formulário do painel esquerdo
 * responsável pelos dados técnicos da operação.
 *
 * @jest-environment jsdom
 */

import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'
import TradeFormLeft from '../TradeFormLeft'

describe('TradeFormLeft', () => {
  const mockHandleChange = jest.fn()
  const mockHandleAssetBlur = jest.fn()
  const mockSetForm = jest.fn()

  const defaultProps = {
    form: {
      ativo: 'PETR4',
      tipo_operacao: 'Compra',
      tipo_ativo: 'Ação',
      tempo_grafico: '5m',
      valor_tick: '0.01',
      setup: 'Pullback',
      datetime_entrada: '2024-01-01T10:00',
      datetime_saida: '2024-01-01T11:00',
      qtd_contratos: '1',
      preco_entrada: '25.00',
      preco_saida: '26.00',
      custo_operacional: '2.50',
      irrf_descontado: '0.10',
      preco_stop: '24.00',
      preco_alvo: '27.00'
    },
    handleChange: mockHandleChange,
    handleAssetBlur: mockHandleAssetBlur,
    setForm: mockSetForm
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('Renderização', () => {
    it('deve renderizar o painel esquerdo', () => {
      render(<TradeFormLeft {...defaultProps} />)
      expect(screen.getByText('Dados da Operação')).toBeInTheDocument()
    })

    it('deve renderizar o input do ativo com valor correto', () => {
      render(<TradeFormLeft {...defaultProps} />)
      const ativoInput = screen.getByPlaceholderText('ATIVO')
      expect(ativoInput).toHaveValue('PETR4')
    })

    it('deve renderizar toggles de direção', () => {
      render(<TradeFormLeft {...defaultProps} />)
      expect(screen.getByText('Compra')).toBeInTheDocument()
      expect(screen.getByText('Venda')).toBeInTheDocument()
    })

    it('deve aplicar classe active ao toggle correto', () => {
      render(<TradeFormLeft {...defaultProps} />)
      const compraBtn = screen.getByText('Compra').closest('button')
      expect(compraBtn).toHaveClass('active')
    })

    it('deve renderizar seção de Configuração', () => {
      render(<TradeFormLeft {...defaultProps} />)
      expect(screen.getByText('Configuração')).toBeInTheDocument()
    })

    it('deve renderizar seção de Timing', () => {
      render(<TradeFormLeft {...defaultProps} />)
      expect(screen.getByText('Timing')).toBeInTheDocument()
    })

    it('deve renderizar seção de Execução & Financeiro', () => {
      render(<TradeFormLeft {...defaultProps} />)
      expect(screen.getByText('Execução & Financeiro')).toBeInTheDocument()
    })

    it('deve renderizar seção de Risco', () => {
      render(<TradeFormLeft {...defaultProps} />)
      expect(screen.getByText('Risco')).toBeInTheDocument()
    })
  })

  describe('Interações', () => {
    it('deve chamar handleChange ao digitar no ativo', () => {
      render(<TradeFormLeft {...defaultProps} />)
      const ativoInput = screen.getByPlaceholderText('ATIVO')

      fireEvent.change(ativoInput, { target: { value: 'VALE3' } })

      expect(mockHandleChange).toHaveBeenCalled()
    })

    it('deve chamar handleAssetBlur ao perder foco do ativo', () => {
      render(<TradeFormLeft {...defaultProps} />)
      const ativoInput = screen.getByPlaceholderText('ATIVO')

      fireEvent.blur(ativoInput)

      expect(mockHandleAssetBlur).toHaveBeenCalled()
    })

    it('deve chamar setForm ao clicar em Compra', () => {
      const props = {
        ...defaultProps,
        form: { ...defaultProps.form, tipo_operacao: 'Venda' }
      }
      render(<TradeFormLeft {...props} />)

      const compraBtn = screen.getByText('Compra').closest('button')
      fireEvent.click(compraBtn)

      expect(mockSetForm).toHaveBeenCalled()
    })

    it('deve chamar setForm ao clicar em Venda', () => {
      render(<TradeFormLeft {...defaultProps} />)

      const vendaBtn = screen.getByText('Venda').closest('button')
      fireEvent.click(vendaBtn)

      expect(mockSetForm).toHaveBeenCalled()
    })

  })

  describe('Validação de Props', () => {
    it('deve renderizar com configuração mínima', () => {
      const minimalProps = {
        form: {
          ativo: '',
          tipo_operacao: 'Compra',
          tipo_ativo: 'Ação',
          tempo_grafico: '',
          valor_tick: '',
          setup: '',
          datetime_entrada: '',
          datetime_saida: '',
          qtd_contratos: '',
          preco_entrada: '',
          preco_saida: '',
          custo_operacional: '',
          irrf_descontado: '',
          preco_stop: '',
          preco_alvo: ''
        },
        handleChange: jest.fn(),
        handleAssetBlur: jest.fn(),
        setForm: jest.fn()
      }

      const { container } = render(<TradeFormLeft {...minimalProps} />)
      expect(container.querySelector('.modal-left-panel')).toBeInTheDocument()
    })
  })
})
