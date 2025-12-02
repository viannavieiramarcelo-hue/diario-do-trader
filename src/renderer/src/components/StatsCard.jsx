import React from 'react'
import PropTypes from 'prop-types'
import './StatsCard.css'

/**
 * Componente reutilizável para cards de estatísticas
 *
 * @param {Object} props
 * @param {string} props.title - Título do card
 * @param {string} props.tooltipText - Texto de ajuda do tooltip
 * @param {string} [props.className] - Classes CSS adicionais
 * @param {Object} [props.style] - Estilos inline opcionais
 * @param {ReactNode} props.children - Conteúdo do card
 */
function StatsCard({ title, tooltipText, className = '', style = {}, children }) {
  return (
    <div className={`stat-card ${className}`} style={style}>
      <div className="card-header">
        <div className="stat-title">
          {title}
          {tooltipText && (
            <svg
              className="info-icon"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <title>{tooltipText}</title>
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
          )}
        </div>
      </div>
      {children}
    </div>
  )
}

StatsCard.propTypes = {
  title: PropTypes.string.isRequired,
  tooltipText: PropTypes.string,
  className: PropTypes.string,
  style: PropTypes.object,
  children: PropTypes.node.isRequired
}

// Memoização para evitar re-renders desnecessários
export default React.memo(StatsCard)
