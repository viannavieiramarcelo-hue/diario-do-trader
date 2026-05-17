import PropTypes from 'prop-types'
import MediaCarousel from './MediaCarousel'
import { OP_BUY } from '../utils'

export function TradeDetailSidebar({
  mediaList,
  mediaIndex,
  setMediaIndex,
  trade,
  onMediaRefresh
}) {
  return (
    <div className="detail-hero">
      <MediaCarousel
        mediaList={mediaList}
        mediaIndex={mediaIndex}
        onMediaIndexChange={setMediaIndex}
        tradeId={trade?.id}
        onMediaRefresh={onMediaRefresh}
      />

      {/* Chips de Detalhes */}
      {trade && (
        <div className="detail-chips">
          <span className="chip-asset">{trade.ativo}</span>
          {trade.tipo_ativo && <span className="chip-asset">{trade.tipo_ativo}</span>}
          {trade.tempo_grafico && <span className="chip-asset">{trade.tempo_grafico}</span>}
          {trade.tipo_operacao && (
            <span className={`tag ${trade.tipo_operacao === OP_BUY ? 'tag-compra' : 'tag-venda'}`}>
              {trade.tipo_operacao.toUpperCase()}
            </span>
          )}
        </div>
      )}
    </div>
  )
}

TradeDetailSidebar.propTypes = {
  mediaList: PropTypes.array.isRequired,
  mediaIndex: PropTypes.number.isRequired,
  setMediaIndex: PropTypes.func.isRequired,
  trade: PropTypes.shape({
    id: PropTypes.number,
    ativo: PropTypes.string,
    tipo_ativo: PropTypes.string,
    tipo_operacao: PropTypes.string,
    tempo_grafico: PropTypes.string
  }),
  onMediaRefresh: PropTypes.func
}
