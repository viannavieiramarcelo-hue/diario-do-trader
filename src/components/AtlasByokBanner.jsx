import PropTypes from 'prop-types'
import { Link } from 'react-router-dom'
import { KeyRound, ExternalLink } from 'lucide-react'

import {
  ATLAS_BYOK_QUOTA_HINT,
  ATLAS_BYOK_REQUIRED_MESSAGE,
  GOOGLE_AI_STUDIO_API_KEYS_URL
} from '@shared/atlasAccess.js'

import './AtlasByokBanner.css'

export default function AtlasByokBanner({ compact = false }) {
  return (
    <div
      className={`atlas-byok-banner${compact ? ' atlas-byok-banner--compact' : ''}`}
      role="status"
    >
      <div className="atlas-byok-banner__title">
        <KeyRound size={16} />
        <span>Chave Gemini necessária</span>
      </div>
      <p className="atlas-byok-banner__text">{ATLAS_BYOK_REQUIRED_MESSAGE}</p>
      {!compact && <p className="atlas-byok-banner__hint">{ATLAS_BYOK_QUOTA_HINT}</p>}
      <div className="atlas-byok-banner__actions">
        <a
          className="atlas-byok-banner__link"
          href={GOOGLE_AI_STUDIO_API_KEYS_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          <ExternalLink size={14} />
          Criar chave no Google AI Studio
        </a>
        <Link className="atlas-byok-banner__link" to="/settings">
          Abrir Configurações
        </Link>
      </div>
    </div>
  )
}

AtlasByokBanner.propTypes = {
  compact: PropTypes.bool
}
