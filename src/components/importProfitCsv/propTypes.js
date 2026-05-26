import PropTypes from 'prop-types'

export const importCsvTradeShape = PropTypes.shape({
  ativo: PropTypes.string,
  tipo_operacao: PropTypes.string,
  qtd_contratos: PropTypes.number,
  preco_entrada: PropTypes.number,
  preco_saida: PropTypes.number,
  datetime_entrada: PropTypes.string,
  datetime_saida: PropTypes.string,
  _meta: PropTypes.shape({
    lineNumber: PropTypes.number,
    bruto: PropTypes.number,
    pontos: PropTypes.number,
    isDuplicate: PropTypes.bool,
    warnings: PropTypes.arrayOf(PropTypes.string)
  })
})

export const importCsvPreviewStatsShape = PropTypes.shape({
  total: PropTypes.number.isRequired,
  selectedCount: PropTypes.number.isRequired,
  duplicates: PropTypes.number.isRequired,
  totalBruto: PropTypes.number.isRequired
})

export const importCsvParseResultShape = PropTypes.shape({
  trades: PropTypes.arrayOf(importCsvTradeShape).isRequired,
  totalSkipped: PropTypes.number,
  accountMeta: PropTypes.object
})
