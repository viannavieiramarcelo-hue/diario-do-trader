/* eslint-env jest */
/**
 * Testes Unitários para MediaUploader
 *
 * Testa o componente de upload de evidências visuais
 * (imagem e vídeo) com progress bar.
 *
 * @jest-environment jsdom
 */

import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'
import MediaUploader from '../MediaUploader'

describe('MediaUploader', () => {
  const mockHandleFile = jest.fn()

  const defaultProps = {
    form: {
      path_imagem: '',
      path_video: ''
    },
    handleFile: mockHandleFile,
    uploadProgress: {
      imagem: 0,
      video: 0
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

    it('deve renderizar botão de adicionar vídeo quando não há vídeo', () => {
      render(<MediaUploader {...defaultProps} />)
      expect(screen.getByText('Adicionar Vídeo')).toBeInTheDocument()
    })

    it('deve renderizar input de arquivo para imagem', () => {
      render(<MediaUploader {...defaultProps} />)
      const imageInput = document.querySelector('#path_imagem')
      expect(imageInput).toBeInTheDocument()
      expect(imageInput).toHaveAttribute('type', 'file')
    })

    it('deve renderizar input de arquivo para vídeo', () => {
      render(<MediaUploader {...defaultProps} />)
      const videoInput = document.querySelector('#path_video')
      expect(videoInput).toBeInTheDocument()
      expect(videoInput).toHaveAttribute('type', 'file')
    })

    it('deve renderizar preview de imagem quando path_imagem existe', () => {
      const props = {
        ...defaultProps,
        form: { ...defaultProps.form, path_imagem: 'path/to/image.jpg' }
      }
      const { container } = render(<MediaUploader {...props} />)
      const img = container.querySelector('img.media-preview-cover')
      expect(img).toBeInTheDocument()
    })

    it('deve renderizar preview de vídeo quando path_video existe', () => {
      const props = {
        ...defaultProps,
        form: { ...defaultProps.form, path_video: 'path/to/video.mp4' }
      }
      const { container } = render(<MediaUploader {...props} />)
      const video = container.querySelector('video.media-preview-cover')
      expect(video).toBeInTheDocument()
    })
  })

  describe('Progress Bar', () => {
    it('deve mostrar progress bar de imagem quando upload está em progresso', () => {
      const props = {
        ...defaultProps,
        uploadProgress: { imagem: 50, video: 0 }
      }
      const { container } = render(<MediaUploader {...props} />)
      const progressBar = container.querySelector('.upload-progress-bar')
      expect(progressBar).toBeInTheDocument()
    })

    it('deve mostrar progress bar de vídeo quando upload está em progresso', () => {
      const props = {
        ...defaultProps,
        uploadProgress: { imagem: 0, video: 75 }
      }
      const { container } = render(<MediaUploader {...props} />)
      const progressBars = container.querySelectorAll('.upload-progress-bar')
      expect(progressBars.length).toBeGreaterThan(0)
    })

    it('não deve mostrar progress bar quando upload está em 0%', () => {
      const { container } = render(<MediaUploader {...defaultProps} />)
      const progressBar = container.querySelector('.upload-progress-bar')
      expect(progressBar).not.toBeInTheDocument()
    })

    it('não deve mostrar progress bar quando upload está em 100%', () => {
      const props = {
        ...defaultProps,
        uploadProgress: { imagem: 100, video: 100 }
      }
      const { container } = render(<MediaUploader {...props} />)
      const progressBar = container.querySelector('.upload-progress-bar')
      expect(progressBar).not.toBeInTheDocument()
    })

    it('deve aplicar largura correta na progress fill', () => {
      const props = {
        ...defaultProps,
        uploadProgress: { imagem: 60, video: 0 }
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

    it('deve aceitar tipos de vídeo corretos', () => {
      render(<MediaUploader {...defaultProps} />)
      const videoInput = document.querySelector('#path_video')
      const acceptAttr = videoInput.getAttribute('accept')

      expect(acceptAttr).toContain('video/mp4')
    })

    it('input de arquivo para imagem deve ter classe file-input-hidden', () => {
      render(<MediaUploader {...defaultProps} />)
      const imageInput = document.querySelector('#path_imagem')
      expect(imageInput).toHaveClass('file-input-hidden')
    })

    it('input de arquivo para vídeo deve ter classe file-input-hidden', () => {
      render(<MediaUploader {...defaultProps} />)
      const videoInput = document.querySelector('#path_video')
      expect(videoInput).toHaveClass('file-input-hidden')
    })
  })

  describe('Preview de Mídia', () => {
    it('deve usar helper getPreview para path local', () => {
      const props = {
        ...defaultProps,
        form: { ...defaultProps.form, path_imagem: 'C:\\path\\to\\image.jpg' }
      }
      const { container } = render(<MediaUploader {...props} />)
      const img = container.querySelector('img.media-preview-cover')

      // getPreview converte \\ para /
      expect(img.src).toContain('local-media://')
    })

    it('deve usar data URI diretamente', () => {
      const dataURI = 'data:image/png;base64,iVBOR...'
      const props = {
        ...defaultProps,
        form: { ...defaultProps.form, path_imagem: dataURI }
      }
      const { container } = render(<MediaUploader {...props} />)
      const img = container.querySelector('img.media-preview-cover')

      expect(img.src).toBe(dataURI)
    })

    it('vídeo deve ter atributo controls', () => {
      const props = {
        ...defaultProps,
        form: { ...defaultProps.form, path_video: 'path/to/video.mp4' }
      }
      const { container } = render(<MediaUploader {...props} />)
      const video = container.querySelector('video.media-preview-cover')

      expect(video).toHaveAttribute('controls')
    })

    it('imagem deve ter alt text "Gráfico"', () => {
      const props = {
        ...defaultProps,
        form: { ...defaultProps.form, path_imagem: 'path/to/image.jpg' }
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

    it('deve ter dois labels no grid (imagem e vídeo)', () => {
      const { container } = render(<MediaUploader {...defaultProps} />)
      const labels = container.querySelectorAll('.media-drop-btn')
      expect(labels.length).toBe(2)
    })
  })
})
