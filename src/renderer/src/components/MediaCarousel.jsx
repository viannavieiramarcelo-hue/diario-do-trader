import PropTypes from 'prop-types'
import { useState, useEffect, useRef } from 'react'
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch'
import * as Icons from './Icons'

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
      {({ zoomIn, zoomOut, resetTransform, state }) => {
        const scale = state?.scale ?? 1
        const isZoomed = scale > 1.01

        return (
          <>
            <div className="media-carousel__toolbar" role="toolbar" aria-label="Controles de zoom">
              <button
                type="button"
                className="media-carousel__toolbar-btn"
                onClick={() => zoomIn()}
                aria-label="Aumentar zoom"
                title="Aumentar zoom"
              >
                <Icons.ZoomIn size={16} />
              </button>
              <button
                type="button"
                className="media-carousel__toolbar-btn"
                onClick={() => zoomOut()}
                aria-label="Diminuir zoom"
                title="Diminuir zoom"
              >
                <Icons.ZoomOut size={16} />
              </button>
              <button
                type="button"
                className="media-carousel__toolbar-btn"
                onClick={() => resetTransform()}
                aria-label="Resetar zoom"
                title="Resetar zoom"
              >
                <Icons.RotateCcw size={14} />
              </button>
            </div>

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
            ) : (
              <div className="media-carousel__zoom-hint">Scroll ou pinça para zoom • Arraste para mover</div>
            )}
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

function MediaCarousel({
  mediaList,
  mediaIndex,
  onMediaIndexChange,
  onMediaRefresh,
  isLoading = false
}) {
  const currentMedia = mediaList[mediaIndex]
  const [imageError, setImageError] = useState(false)
  const retriedRef = useRef(false)

  useEffect(() => {
    setImageError(false)
    retriedRef.current = false
  }, [currentMedia?.key, currentMedia?.src])

  const handleImageError = () => {
    if (!retriedRef.current && typeof onMediaRefresh === 'function') {
      retriedRef.current = true
      onMediaRefresh({ forceRefresh: true })
      return
    }
    setImageError(true)
  }

  if (isLoading) {
    return (
      <div className="media-carousel">
        <div className="media-carousel__empty">Carregando mídia...</div>
      </div>
    )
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
      <div className="media-carousel__stage">
        {currentMedia.type === 'image' ? (
          imageError ? (
            <p className="media-carousel__empty">Imagem não encontrada</p>
          ) : (
            <DetailZoomPan
              src={currentMedia.src}
              mediaKey={currentMedia.key || currentMedia.src}
              onError={handleImageError}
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
  onMediaRefresh: PropTypes.func,
  isLoading: PropTypes.bool
}

export default MediaCarousel
