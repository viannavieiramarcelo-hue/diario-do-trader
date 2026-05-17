/* eslint-env jest */
/**
 * Testes Unitários para TradeFormRight
 *
 * Testa o componente de formulário do painel direito
 * responsável pelo diário e narrativa do trade.
 *
 * @jest-environment jsdom
 */

import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'
import TradeFormRight from '../TradeFormRight'

describe('TradeFormRight', () => {
  const mockHandleChange = jest.fn()
  const mockHandleFile = jest.fn()
  const mockOnClose = jest.fn()

  const defaultProps = {
    form: {
      contexto: 'Análise do contexto',
      execucao: 'Execução do trade',
      aprendizado: 'Lição aprendida',
      path_imagem: '',
      path_video: ''
    },
    handleChange: mockHandleChange,
    handleFile: mockHandleFile,
    uploadProgress: {
      imagem: 0,
      video: 0
    },
    validationError: null,
    isSaving: false,
    editData: null,
    onClose: mockOnClose
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('Renderização', () => {
    it('deve renderizar o painel direito', () => {
      render(<TradeFormRight {...defaultProps} />)
      expect(screen.getByText('Diário de Trade')).toBeInTheDocument()
    })

    it('deve renderizar seção Contexto & Gatilho', () => {
      render(<TradeFormRight {...defaultProps} />)
      expect(screen.getByText('Contexto & Gatilho')).toBeInTheDocument()
    })

    it('deve renderizar seção Execução & Sentimento', () => {
      render(<TradeFormRight {...defaultProps} />)
      expect(screen.getByText('Execução & Sentimento')).toBeInTheDocument()
    })

    it('deve renderizar seção Lição Aprendida', () => {
      render(<TradeFormRight {...defaultProps} />)
      expect(screen.getByText('Lição Aprendida')).toBeInTheDocument()
    })

    it('deve renderizar MediaUploader', () => {
      render(<TradeFormRight {...defaultProps} />)
      expect(screen.getByText('Evidências Visuais')).toBeInTheDocument()
    })

    it('deve renderizar botão Cancelar', () => {
      render(<TradeFormRight {...defaultProps} />)
      expect(screen.getByText('Cancelar')).toBeInTheDocument()
    })

    it('deve renderizar botão Registrar Trade quando não está editando', () => {
      render(<TradeFormRight {...defaultProps} />)
      expect(screen.getByText('Registrar Trade')).toBeInTheDocument()
    })

    it('deve renderizar botão Salvar Alterações quando está editando', () => {
      const props = { ...defaultProps, editData: { id: 1 } }
      render(<TradeFormRight {...props} />)
      expect(screen.getByText('Salvar Alterações')).toBeInTheDocument()
    })

    it('deve renderizar Salvando... quando isSaving é true', () => {
      const props = { ...defaultProps, isSaving: true }
      render(<TradeFormRight {...props} />)
      expect(screen.getByText('Salvando...')).toBeInTheDocument()
    })

    it('deve renderizar mensagem de erro de validação', () => {
      const props = { ...defaultProps, validationError: 'Erro de validação' }
      render(<TradeFormRight {...props} />)
      expect(screen.getByText('Erro de validação')).toBeInTheDocument()
    })
  })

  describe('Interações', () => {
    it('deve chamar onClose ao clicar em Cancelar', () => {
      render(<TradeFormRight {...defaultProps} />)

      const cancelBtn = screen.getByText('Cancelar').closest('button')
      fireEvent.click(cancelBtn)

      expect(mockOnClose).toHaveBeenCalledTimes(1)
    })

    it('deve desabilitar botão submit quando isSaving é true', () => {
      const props = { ...defaultProps, isSaving: true }
      render(<TradeFormRight {...props} />)

      const submitBtn = screen.getByText('Salvando...').closest('button')
      expect(submitBtn).toBeDisabled()
    })

    it('não deve desabilitar botão submit quando isSaving é false', () => {
      render(<TradeFormRight {...defaultProps} />)

      const submitBtn = screen.getByText('Registrar Trade').closest('button')
      expect(submitBtn).not.toBeDisabled()
    })
  })

  describe('Estados', () => {
    it('deve renderizar sem erro de validação por padrão', () => {
      render(<TradeFormRight {...defaultProps} />)
      expect(screen.queryByClassName('validation-error-box')).not.toBeInTheDocument()
    })

    it('deve mostrar progresso de upload quando uploadProgress > 0', () => {
      const props = {
        ...defaultProps,
        uploadProgress: { imagem: 50, video: 0 }
      }
      render(<TradeFormRight {...props} />)
      // MediaUploader deve renderizar progress bar
      const progressBar = document.querySelector('.upload-progress-bar')
      expect(progressBar).toBeInTheDocument()
    })
  })
})
