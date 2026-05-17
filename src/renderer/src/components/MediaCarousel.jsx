import PropTypes from 'prop-types'
import { useState } from 'react'
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch'
import * as Icons from './Icons'

/**
 * Componente de Carrossel de Mídia para Trade Detail
 *
 * Exibe imagens com zoom/pan e vídeos com controles
 * Navegação por indicadores clicáveis na parte inferior
 *
 * @component
 */
function MediaCarousel({ mediaList, mediaIndex, onMediaIndexChange, tradeId, onMediaRefresh }) {
  const currentMedia = mediaList[mediaIndex]
  const [isEditing, setIsEditing] = useState(false)

  const handleEditInPaint = async () => {
    if (!tradeId || isEditing) return

    setIsEditing(true)
    try {
      // Aguarda o Paint fechar (a API agora espera o fechamento do processo)
      const result = await window.api.openImageInEditor(tradeId)
      if (result.success && result.data?.closed) {
        // Paint foi fechado - recarrega a imagem automaticamente
        if (onMediaRefresh) {
          onMediaRefresh()
        }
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
    return <div style={{ color: '#52525b' }}>Sem registro visual</div>
  }

  return (
    <>
      {/* Botão de Editar no Paint - apenas para imagens */}
      {currentMedia.type === 'image' && tradeId && (
        <button
          onClick={handleEditInPaint}
          disabled={isEditing}
          title="Editar imagem no Paint"
          style={{
            position: 'absolute',
            top: '12px',
            left: '12px',
            background: 'rgba(0, 0, 0, 0.7)',
            color: 'white',
            border: 'none',
            padding: '8px 12px',
            borderRadius: '8px',
            cursor: isEditing ? 'wait' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '12px',
            fontWeight: 500,
            backdropFilter: 'blur(4px)',
            zIndex: 30,
            opacity: isEditing ? 0.6 : 1,
            transition: 'all 0.2s ease'
          }}
          onMouseOver={(e) => !isEditing && (e.target.style.background = 'rgba(59, 130, 246, 0.8)')}
          onMouseOut={(e) => !isEditing && (e.target.style.background = 'rgba(0, 0, 0, 0.7)')}
        >
          <Icons.Edit size={14} />
          {isEditing ? 'Abrindo...' : 'Editar no Paint'}
        </button>
      )}

      {currentMedia.type === 'image' ? (
        <TransformWrapper
          key={currentMedia.src}
          initialScale={1}
          minScale={0.5}
          maxScale={8}
          centerOnInit
          wheel={{ step: 0.1 }}
        >
          {(params) => {
            const { state } = params
            const scale = state?.scale || 1
            return (
              <>
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    overflow: 'hidden',
                    cursor: scale > 1 ? 'grab' : 'default',
                    userSelect: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <TransformComponent
                    wrapperStyle={{
                      width: '100%',
                      height: '100%'
                    }}
                    contentStyle={{
                      width: '100%',
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <img
                      src={currentMedia.src}
                      alt="Trade"
                      className="detail-media-img"
                      draggable={false}
                      style={{
                        maxWidth: '100%',
                        maxHeight: '100%',
                        objectFit: 'contain'
                      }}
                      onError={(e) => {
                        e.target.style.display = 'none'
                        e.target.parentElement.innerHTML +=
                          '<div style="color: #ef4444; font-size: 14px;">⚠️ Imagem não encontrada</div>'
                      }}
                    />
                  </TransformComponent>
                </div>

                {/* Zoom Indicator */}
                {scale > 1 && (
                  <div
                    style={{
                      position: 'absolute',
                      bottom: '16px',
                      right: '16px',
                      background: 'rgba(0, 0, 0, 0.7)',
                      color: 'white',
                      padding: '6px 12px',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: 600,
                      backdropFilter: 'blur(4px)',
                      userSelect: 'none',
                      pointerEvents: 'none',
                      zIndex: 10
                    }}
                  >
                    {Math.round(scale * 100)}%
                  </div>
                )}
              </>
            )
          }}
        </TransformWrapper>
      ) : (
        <video src={currentMedia.src} controls className="detail-media-img" preload="metadata" />
      )}

      {/* Carousel Navigation - Centro Inferior */}
      {mediaList.length > 1 && (
        <div
          style={{
            position: 'absolute',
            bottom: '16px',
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            gap: '8px',
            padding: '8px 16px',
            background: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(8px)',
            borderRadius: '20px',
            cursor: 'pointer',
            zIndex: 20,
            userSelect: 'none'
          }}
          onClick={() => onMediaIndexChange((mediaIndex + 1) % mediaList.length)}
        >
          {mediaList.map((_, idx) => (
            <div
              key={idx}
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: mediaIndex === idx ? '#ffffff' : 'rgba(255, 255, 255, 0.4)',
                transition: 'all 0.3s ease'
              }}
            />
          ))}
        </div>
      )}
    </>
  )
}

MediaCarousel.propTypes = {
  mediaList: PropTypes.arrayOf(
    PropTypes.shape({
      type: PropTypes.oneOf(['image', 'video']).isRequired,
      src: PropTypes.string.isRequired
    })
  ).isRequired,
  mediaIndex: PropTypes.number.isRequired,
  onMediaIndexChange: PropTypes.func.isRequired,
  tradeId: PropTypes.number,
  onMediaRefresh: PropTypes.func
}

export default MediaCarousel
