import { useState, useCallback } from 'react'
import PropTypes from 'prop-types'
import * as Icons from './Icons'
import {
  ACCEPTED_IMAGE_TYPES,
  ACCEPTED_VIDEO_TYPES,
  classifyMediaFile,
  dispatchMediaFile
} from '../utils'

const getPreview = (path) => {
  if (!path) return null
  if (path.startsWith('data:') || path.startsWith('local-media://')) return path
  return `local-media://${path.replace(/\\/g, '/')}`
}

export default function MediaUploader({ form, handleFile, uploadProgress }) {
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
    // Só desativa quando sai do container (não apenas de um filho)
    if (e.currentTarget.contains(e.relatedTarget)) return
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault()
      e.stopPropagation()
      setIsDragging(false)
      const files = Array.from(e.dataTransfer?.files || [])
      // Ordena para anexar imagem antes de vídeo se ambos vierem juntos
      files
        .sort((a) => (classifyMediaFile(a) === 'path_imagem' ? -1 : 1))
        .some((file) => dispatchMediaFile(file, handleFile))
    },
    [handleFile]
  )

  return (
    <div
      className={`media-section-pt media-dropzone ${isDragging ? 'is-dragging' : ''}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="section-header section-header-mb-16">
        <Icons.Image /> Evidências Visuais
        <span className="media-dropzone-hint">Cole (Ctrl+V) ou arraste imagens/vídeos aqui</span>
      </div>
      <div className="media-grid-modern">
        <label htmlFor="path_imagem" className="media-drop-btn">
          {form.path_imagem ? (
            <img src={getPreview(form.path_imagem)} className="media-preview-cover" alt="Gráfico" />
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

        <label htmlFor="path_video" className="media-drop-btn">
          {form.path_video ? (
            <video
              src={getPreview(form.path_video)}
              className="media-preview-cover"
              muted
              style={{ pointerEvents: 'none' }}
            />
          ) : (
            <>
              <Icons.Video size={24} />
              <span>Adicionar Vídeo</span>
              {uploadProgress.video > 0 && uploadProgress.video < 100 && (
                <div className="upload-progress-bar">
                  <div
                    className="progress-fill"
                    style={{ width: `${uploadProgress.video}%` }}
                  ></div>
                </div>
              )}
            </>
          )}
          <input
            type="file"
            id="path_video"
            accept={ACCEPTED_VIDEO_TYPES.join(',')}
            onChange={(e) => handleFile(e, 'path_video')}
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
    path_imagem: PropTypes.string,
    path_video: PropTypes.string
  }).isRequired,
  handleFile: PropTypes.func.isRequired,
  uploadProgress: PropTypes.shape({
    imagem: PropTypes.number,
    video: PropTypes.number
  }).isRequired
}
