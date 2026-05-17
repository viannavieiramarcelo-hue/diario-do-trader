/* eslint-env jest */
/**
 * Testes Unitários para SuccessAnimation
 *
 * Testa o componente de animação de sucesso
 * exibido após salvar um trade.
 *
 * @jest-environment jsdom
 */

import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import SuccessAnimation from '../SuccessAnimation'

describe('SuccessAnimation', () => {
  describe('Renderização', () => {
    it('deve renderizar o título "Sucesso!"', () => {
      render(<SuccessAnimation editData={null} />)
      expect(screen.getByText('Sucesso!')).toBeInTheDocument()
    })

    it('deve renderizar mensagem de trade salvo quando não está editando', () => {
      render(<SuccessAnimation editData={null} />)
      expect(screen.getByText('Trade salvo corretamente.')).toBeInTheDocument()
    })

    it('deve renderizar mensagem de trade atualizado quando está editando', () => {
      render(<SuccessAnimation editData={{ id: 1 }} />)
      expect(screen.getByText('Trade atualizado corretamente.')).toBeInTheDocument()
    })

    it('deve renderizar ícone de check', () => {
      const { container } = render(<SuccessAnimation editData={null} />)
      const svg = container.querySelector('svg')
      expect(svg).toBeInTheDocument()
    })

    it('deve renderizar círculo de sucesso', () => {
      const { container } = render(<SuccessAnimation editData={null} />)
      const circle = container.querySelector('.success-icon-circle')
      expect(circle).toBeInTheDocument()
    })

    it('deve ter classe de layout correta', () => {
      const { container } = render(<SuccessAnimation editData={null} />)
      const animationContainer = container.querySelector('.success-animation-layout')
      expect(animationContainer).toBeInTheDocument()
    })
  })

  describe('Props', () => {
    it('deve funcionar com editData undefined', () => {
      render(<SuccessAnimation editData={undefined} />)
      expect(screen.getByText('Trade salvo corretamente.')).toBeInTheDocument()
    })

    it('deve funcionar com editData null', () => {
      render(<SuccessAnimation editData={null} />)
      expect(screen.getByText('Trade salvo corretamente.')).toBeInTheDocument()
    })

    it('deve funcionar com editData como objeto vazio', () => {
      render(<SuccessAnimation editData={{}} />)
      expect(screen.getByText('Trade atualizado corretamente.')).toBeInTheDocument()
    })

    it('deve funcionar com editData completo', () => {
      const editDataComplete = {
        id: 1,
        ativo: 'PETR4',
        tipo_operacao: 'Compra'
      }
      render(<SuccessAnimation editData={editDataComplete} />)
      expect(screen.getByText('Trade atualizado corretamente.')).toBeInTheDocument()
    })
  })

  describe('Animações Framer Motion', () => {
    it('deve ter motion.div como container', () => {
      const { container } = render(<SuccessAnimation editData={null} />)
      // Container principal com classes de animação
      expect(container.querySelector('.success-animation-container')).toBeInTheDocument()
    })

    it('deve ter heading como motion element', () => {
      const { container } = render(<SuccessAnimation editData={null} />)
      const heading = container.querySelector('.success-heading')
      expect(heading).toBeInTheDocument()
      expect(heading.tagName).toBe('H2')
    })

    it('deve ter parágrafo como motion element', () => {
      const { container } = render(<SuccessAnimation editData={null} />)
      const paragraph = container.querySelector('.success-paragraph')
      expect(paragraph).toBeInTheDocument()
      expect(paragraph.tagName).toBe('P')
    })
  })
})
