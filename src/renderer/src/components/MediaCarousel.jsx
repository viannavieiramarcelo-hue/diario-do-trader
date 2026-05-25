import PropTypes from 'prop-types'
import { useState, useEffect, useRef } from 'react'
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch'
import * as Icons from './Icons'
import { api } from '../services/apiClient'

function DetailZoomPan({ src, mediaKey, onError }) {
  return (
    <TransformWrapper
      key={mediaKey}
      initialScale={1}
      minScale={0.5}
      maxScale={8}
      centerOnInit
      centerZoomedOut
      limitToBounds={false}
      wheel={{ step: 0.12 }}
      pinch={{ step: 5 }}
      panning={{ velocityDisabled: true }}
      doubleClick={{ mode: 'zoomIn', step: 0.7 }}
    >
      {({ state }) => {
        const scale = state?.scale ?? 1
        const isZoomed = scale > 1.01

        return (
          <>
            <div
              className="media-carousel__stage-inner"
              style={{
                width: '100%',
                height: '100%',
                overflow: 'hidden',
                cursor: isZoomed ? 'grab' : 'default',
                userSelect: 'none'
              }}
            >
              <TransformComponent
                wrapperStyle={{ width: '100%', height: '100%' }}
                contentStyle={{ width: '100%', height: '100%' }}
              >
                <img
                  src={src}
                  alt="Gráfico do trade"
                  className="detail-media-img detail-media-img--zoom"
                  draggable={false}
                  onError={onError}
                />
              </TransformComponent>
            </div>

            {isZoomed ? (
              <div className="media-carousel__zoom-label">{Math.round(scale * 100)}%</div>
            ) : null}
          </>
        )
      }}
    </TransformWrapper>
  )
}

DetailZoomPan.propTypes = {
  src: PropTypes.string.isRequired,
  mediaKey: PropTypes.string.isRequired,
  onError: PropTypes.func.isRequired
}

function MediaCarousel({ mediaList, mediaIndex, onMediaIndexChange, tradeId, onMediaRefresh }) {
  const currentMedia = mediaList[mediaIndex]
  const [isEditing, setIsEditing] = useState(false)
  const [imageError, setImageError] = useState(false)

  useEffect(() => {
    setImageError(false)
  }, [currentMedia?.key, currentMedia?.src])

  const handleEditInPaint = async () => {
    if (!tradeId || isEditing) return

    setIsEditing(true)
    try {
      const result = await api.openImageInEditor(tradeId)
      if (result.success && result.data?.closed && onMediaRefresh) {
        onMediaRefresh()
      } else if (!result.success) {
        console.error('Erro ao abrir imagem:', result.error)
      }
    } catch (error) {
      console.error('Erro ao abrir imagem no editor:', error)
    } finally {
      setIsEditing(false)
    }
  }

  if (!currentMedia) {
    return (
      <div className="media-carousel">
        <div className="media-carousel__empty">Sem registro visual</div>
      </div>
    )
  }

  return (
    <div className="media-carousel">
      {currentMedia.type === 'image' && tradeId ? (
        <button
          type="button"
          onClick={handleEditInPaint}
          disabled={isEditing}
          title="Editar imagem no Paint"
          className="media-carousel__paint-btn"
        >
          <Icons.Edit size={14} />
          {isEditing ? 'Abrindo...' : 'Editar no Paint'}
        </button>
      ) : null}

      <div className="media-carousel__stage">
        {currentMedia.type === 'image' ? (
          imageError ? (
            <p className="media-carousel__empty">Imagem não encontrada</p>
          ) : (
            <DetailZoomPan
              src={currentMedia.src}
              mediaKey={currentMedia.key || currentMedia.src}
              onError={() => setImageError(true)}
            />
          )
        ) : (
          <video
            src={currentMedia.src}
            controls
            className="detail-media-img detail-media-img--video"
            preload="metadata"
          />
        )}
      </div>

      {mediaList.length > 1 ? (
        <div
          className="media-carousel-dots"
          role="button"
          tabIndex={0}
          onClick={() => onMediaIndexChange((mediaIndex + 1) % mediaList.length)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onMediaIndexChange((mediaIndex + 1) % mediaList.length)
            }
          }}
        >
          {mediaList.map((_, idx) => (
            <div
              key={idx}
              className={`media-carousel-dot ${mediaIndex === idx ? 'media-carousel-dot--active' : ''}`}
            />
          ))}
        </div>
      ) : null}
    </div>
  )
}

MediaCarousel.propTypes = {
  mediaList: PropTypes.arrayOf(
    PropTypes.shape({
      type: PropTypes.oneOf(['image', 'video']).isRequired,
      src: PropTypes.string.isRequired,
      key: PropTypes.string
    })
  ).isRequired,
  mediaIndex: PropTypes.number.isRequired,
  onMediaIndexChange: PropTypes.func.isRequired,
  tradeId: PropTypes.number,
  onMediaRefresh: PropTypes.func
}

export default MediaCarousel
