import { useState, useCallback } from 'react'
import PropTypes from 'prop-types'
import * as Icons from './Icons'
import { ACCEPTED_IMAGE_TYPES, classifyMediaFile, dispatchMediaFile } from '../utils'
import { getMediaPreviewSrc } from '../utils/tradeMediaPreview'

export default function MediaUploader({ form, handleFile, uploadProgress, isPreviewLoading = false }) {
  const [isDragging, setIsDragging] = useState(false)

  const handleDragOver = useCallback((e) => {
    if (!e.dataTransfer?.types?.includes('Files')) return
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.currentTarget.contains(e.relatedTarget)) return
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault()
      e.stopPropagation()
      setIsDragging(false)
      const files = Array.from(e.dataTransfer?.files || [])
      files.some((file) => {
        if (classifyMediaFile(file) !== 'path_imagem') return false
        return dispatchMediaFile(file, handleFile)
      })
    },
    [handleFile]
  )

  const previewSrc = getMediaPreviewSrc(form.path_imagem)
  const showLoading = isPreviewLoading && !previewSrc

  return (
    <div
      className={`media-section-pt media-dropzone ${isDragging ? 'is-dragging' : ''}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="section-header section-header-mb-16">
        <Icons.Image /> Evidências Visuais
        <span className="media-dropzone-hint">Cole (Ctrl+V) ou arraste imagens aqui</span>
      </div>
      <div className="media-grid-modern media-grid-modern--single">
        <label htmlFor="path_imagem" className="media-drop-btn">
          {previewSrc ? (
            <img src={previewSrc} className="media-preview-cover" alt="Gráfico" />
          ) : showLoading ? (
            <>
              <Icons.Image size={24} />
              <span>Carregando imagem...</span>
            </>
          ) : (
            <>
              <Icons.Image size={24} />
              <span>Adicionar Imagem</span>
              {uploadProgress.imagem > 0 && uploadProgress.imagem < 100 && (
                <div className="upload-progress-bar">
                  <div
                    className="progress-fill"
                    style={{ width: `${uploadProgress.imagem}%` }}
                  ></div>
                </div>
              )}
            </>
          )}
          <input
            type="file"
            id="path_imagem"
            accept={ACCEPTED_IMAGE_TYPES.join(',')}
            onChange={(e) => handleFile(e, 'path_imagem')}
            className="file-input-hidden"
          />
        </label>
      </div>

      {isDragging && (
        <div className="media-drop-overlay" aria-hidden="true">
          <Icons.Image size={32} />
          <span>Solte para anexar</span>
        </div>
      )}
    </div>
  )
}

MediaUploader.propTypes = {
  form: PropTypes.shape({
    path_imagem: PropTypes.string
  }).isRequired,
  handleFile: PropTypes.func.isRequired,
  uploadProgress: PropTypes.shape({
    imagem: PropTypes.number
  }).isRequired,
  isPreviewLoading: PropTypes.bool
}
