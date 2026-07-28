import PropTypes from 'prop-types'
import { useState, useEffect, useRef } from 'react'
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch'
import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react'

function DetailZoomPan({ src, mediaKey, onError, onInteractingChange }) {
  const panningRef = useRef(false)
  const zoomedRef = useRef(false)

  const reportInteracting = () => {
    if (typeof onInteractingChange === 'function') {
      onInteractingChange(panningRef.current || zoomedRef.current)
    }
  }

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
      onPanningStart={() => {
        panningRef.current = true
        reportInteracting()
      }}
      onPanningStop={() => {
        panningRef.current = false
        reportInteracting()
      }}
      onTransformed={(_ref, state) => {
        zoomedRef.current = (state?.scale ?? 1) > 1.01
        reportInteracting()
      }}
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
                <ZoomIn size={16} />
              </button>
              <button
                type="button"
                className="media-carousel__toolbar-btn"
                onClick={() => zoomOut()}
                aria-label="Diminuir zoom"
                title="Diminuir zoom"
              >
                <ZoomOut size={16} />
              </button>
              <button
                type="button"
                className="media-carousel__toolbar-btn"
                onClick={() => resetTransform()}
                aria-label="Resetar zoom"
                title="Resetar zoom"
              >
                <RotateCcw size={14} />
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
              <div className="media-carousel__zoom-hint">
                Scroll ou pinça para zoom • Arraste para mover
              </div>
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
  onError: PropTypes.func.isRequired,
  onInteractingChange: PropTypes.func
}

function MediaCarousel({
  mediaList,
  mediaIndex,
  onMediaIndexChange,
  onMediaRefresh,
  onChartInteractingChange,
  onAttach,
  isLoading = false
}) {
  const currentMedia = mediaList[mediaIndex]
  const [imageError, setImageError] = useState(false)
  const retriedRef = useRef(false)

  useEffect(() => {
    setImageError(false)
    retriedRef.current = false
    if (typeof onChartInteractingChange === 'function') {
      onChartInteractingChange(false)
    }
  }, [currentMedia?.key, currentMedia?.src, onChartInteractingChange])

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
      <div className="media-carousel media-carousel--empty">
        <div className="media-carousel__empty media-carousel__empty--action" role="status">
          <p className="media-carousel__empty-title">Sem gráfico anexado</p>
          <p className="media-carousel__empty-hint">Opcional — anexe quando quiser revisar o setup visual.</p>
          {typeof onAttach === 'function' ? (
            <button type="button" className="media-carousel__attach-btn" onClick={onAttach}>
              Anexar gráfico
            </button>
          ) : null}
        </div>
      </div>
    )
  }

  return (
    <div className="media-carousel">
      <div className="media-carousel__stage">
        {imageError ? (
          <p className="media-carousel__empty">Imagem não encontrada</p>
        ) : (
          <DetailZoomPan
            src={currentMedia.src}
            mediaKey={currentMedia.key || currentMedia.src}
            onError={handleImageError}
            onInteractingChange={onChartInteractingChange}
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
      type: PropTypes.oneOf(['image']).isRequired,
      src: PropTypes.string.isRequired,
      key: PropTypes.string
    })
  ).isRequired,
  mediaIndex: PropTypes.number.isRequired,
  onMediaIndexChange: PropTypes.func.isRequired,
  onMediaRefresh: PropTypes.func,
  onChartInteractingChange: PropTypes.func,
  onAttach: PropTypes.func,
  isLoading: PropTypes.bool
}

export default MediaCarousel
