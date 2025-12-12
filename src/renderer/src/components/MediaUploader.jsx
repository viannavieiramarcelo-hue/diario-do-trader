import PropTypes from 'prop-types'
import * as Icons from './Icons'
import { ACCEPTED_IMAGE_TYPES, ACCEPTED_VIDEO_TYPES } from '../utils'

const getPreview = (path) => {
  if (!path) return null
  if (path.startsWith('data:')) return path
  return `local-media://${path.replace(/\\/g, '/')}`
}

export default function MediaUploader({ form, handleFile, uploadProgress }) {
  return (
    <div className="media-section-pt">
      <div className="section-header section-header-mb-16">
        <Icons.Image /> Evidências Visuais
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
