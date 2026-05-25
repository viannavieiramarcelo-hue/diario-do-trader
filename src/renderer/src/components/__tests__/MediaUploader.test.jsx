/* eslint-env jest */
/**
 * @jest-environment jsdom
 */

import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import MediaUploader from '../MediaUploader'

describe('MediaUploader', () => {
  const mockHandleFile = jest.fn()

  const defaultProps = {
    form: {
      path_imagem: ''
    },
    handleFile: mockHandleFile,
    uploadProgress: {
      imagem: 0
    }
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('Renderização', () => {
    it('deve renderizar título "Evidências Visuais"', () => {
      render(<MediaUploader {...defaultProps} />)
      expect(screen.getByText('Evidências Visuais')).toBeInTheDocument()
    })

    it('deve renderizar botão de adicionar imagem quando não há imagem', () => {
      render(<MediaUploader {...defaultProps} />)
      expect(screen.getByText('Adicionar Imagem')).toBeInTheDocument()
    })

    it('não deve renderizar opção de vídeo', () => {
      render(<MediaUploader {...defaultProps} />)
      expect(screen.queryByText('Adicionar Vídeo')).not.toBeInTheDocument()
      expect(document.querySelector('#path_video')).not.toBeInTheDocument()
    })

    it('deve renderizar input de arquivo para imagem', () => {
      render(<MediaUploader {...defaultProps} />)
      const imageInput = document.querySelector('#path_imagem')
      expect(imageInput).toBeInTheDocument()
      expect(imageInput).toHaveAttribute('type', 'file')
    })

    it('deve renderizar preview de imagem quando path_imagem é data URL', () => {
      const props = {
        ...defaultProps,
        form: { path_imagem: 'data:image/png;base64,iVBORw0KGgo=' }
      }
      const { container } = render(<MediaUploader {...props} />)
      const img = container.querySelector('img.media-preview-cover')
      expect(img).toBeInTheDocument()
    })
  })

  describe('Progress Bar', () => {
    it('deve mostrar progress bar de imagem quando upload está em progresso', () => {
      const props = {
        ...defaultProps,
        uploadProgress: { imagem: 50 }
      }
      const { container } = render(<MediaUploader {...props} />)
      const progressBar = container.querySelector('.upload-progress-bar')
      expect(progressBar).toBeInTheDocument()
    })

    it('não deve mostrar progress bar quando upload está em 0%', () => {
      const { container } = render(<MediaUploader {...defaultProps} />)
      const progressBar = container.querySelector('.upload-progress-bar')
      expect(progressBar).not.toBeInTheDocument()
    })

    it('deve aplicar largura correta na progress fill', () => {
      const props = {
        ...defaultProps,
        uploadProgress: { imagem: 60 }
      }
      const { container } = render(<MediaUploader {...props} />)
      const progressFill = container.querySelector('.progress-fill')
      expect(progressFill).toHaveStyle({ width: '60%' })
    })
  })

  describe('Interações', () => {
    it('deve aceitar tipos de imagem corretos', () => {
      render(<MediaUploader {...defaultProps} />)
      const imageInput = document.querySelector('#path_imagem')
      const acceptAttr = imageInput.getAttribute('accept')

      expect(acceptAttr).toContain('image/jpeg')
      expect(acceptAttr).toContain('image/png')
    })

    it('input de arquivo para imagem deve ter classe file-input-hidden', () => {
      render(<MediaUploader {...defaultProps} />)
      const imageInput = document.querySelector('#path_imagem')
      expect(imageInput).toHaveClass('file-input-hidden')
    })
  })

  describe('Preview de Mídia', () => {
    it('deve usar helper getPreview para URL https', () => {
      const props = {
        ...defaultProps,
        form: { path_imagem: 'https://example.com/chart.png' }
      }
      const { container } = render(<MediaUploader {...props} />)
      const img = container.querySelector('img.media-preview-cover')
      expect(img.src).toBe('https://example.com/chart.png')
    })

    it('não deve renderizar preview para path relativo sem resolver', () => {
      const props = {
        ...defaultProps,
        form: { path_imagem: 'images/uuid.jpg' }
      }
      const { container } = render(<MediaUploader {...props} />)
      expect(container.querySelector('img.media-preview-cover')).not.toBeInTheDocument()
      expect(screen.getByText('Adicionar Imagem')).toBeInTheDocument()
    })

    it('imagem deve ter alt text "Gráfico"', () => {
      const props = {
        ...defaultProps,
        form: { path_imagem: 'data:image/png;base64,abc' }
      }
      const { container } = render(<MediaUploader {...props} />)
      const img = container.querySelector('img.media-preview-cover')
      expect(img).toHaveAttribute('alt', 'Gráfico')
    })
  })

  describe('Grid Layout', () => {
    it('deve usar grid layout para mídia', () => {
      const { container } = render(<MediaUploader {...defaultProps} />)
      const grid = container.querySelector('.media-grid-modern')
      expect(grid).toBeInTheDocument()
    })

    it('deve ter um único slot de upload (somente imagem)', () => {
      const { container } = render(<MediaUploader {...defaultProps} />)
      const labels = container.querySelectorAll('.media-drop-btn')
      expect(labels.length).toBe(1)
    })
  })
})
