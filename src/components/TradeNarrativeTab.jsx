import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  NotebookPen,
  Plus
} from 'lucide-react'
import { formatCurrency, OP_BUY, parseMarkdown } from '../utils'
import { isSeguiuPlanoNao, isSeguiuPlanoSim } from '@shared/trade/seguiuPlano.js'
import {
  computeTradeDiscipline,
  disciplineTone,
  getTradeRiskReward
} from '../utils/diaryDiscipline'
import { isMetricsOnlyTrade } from '../utils/tradeModalHelpers'
import './TradeNarrativeTab.css'

const hasText = (value) => Boolean(value && String(value).trim())

function formatPontos(pontos) {
  if (pontos == null || Number.isNaN(Number(pontos))) return '—'
  const n = Math.round(Number(pontos) * 10) / 10
  const body = Number.isInteger(n) ? String(Math.abs(n)) : Math.abs(n).toFixed(1)
  return `${n > 0 ? '+' : n < 0 ? '−' : ''}${body}`
}

function formatPrice(value) {
  if (value == null || value === '' || Number.isNaN(Number(value))) return null
  return Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 2 })
}

function buildMindsetChips(trade) {
  const chips = []
  if (isSeguiuPlanoSim(trade.seguiu_plano)) {
    chips.push({ key: 'plano', label: 'Seguiu o Plano', tone: 'ok' })
  } else if (isSeguiuPlanoNao(trade.seguiu_plano)) {
    chips.push({ key: 'plano', label: 'Fora do Plano', tone: 'off' })
  }
  if (hasText(trade.estado_emocional)) {
    chips.push({ key: 'emocao', label: trade.estado_emocional.trim(), tone: 'emotion' })
  }
  if (hasText(trade.contexto_mercado)) {
    chips.push({ key: 'mercado', label: trade.contexto_mercado.trim(), tone: 'market' })
  }
  return chips
}

function buildSetupChips(trade) {
  const chips = []
  const setupText = trade.setup?.trim()
  const brooksTag = trade.modelo_al_brooks?.trim()

  if (setupText) {
    chips.push({ key: 'setup', label: setupText, variant: 'setup' })
  }
  if (brooksTag && (!setupText || setupText.toLowerCase() !== brooksTag.toLowerCase())) {
    chips.push({ key: 'brooks', label: brooksTag, variant: 'brooks' })
  }
  return chips
}

function StatCell({ label, value, tone, emptyLabel = '—' }) {
  const empty = value == null || value === ''
  return (
    <div className={`jrnl-stat${empty ? ' is-empty' : ''}`}>
      <span className="jrnl-stat__key">{label}</span>
      <span className={`jrnl-stat__val${tone ? ` is-${tone}` : ''}`}>
        {empty ? emptyLabel : value}
      </span>
    </div>
  )
}

StatCell.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.node,
  tone: PropTypes.oneOf(['gain', 'loss', 'stop', 'target']),
  emptyLabel: PropTypes.string
}

/**
 * Coluna direita unificada: página 1 = narrativa + mindset;
 * página 2 = dashboard institucional de execução. Sem abas.
 */
export default function TradeNarrativeTab({ trade, metrics, onEdit }) {
  const [page, setPage] = useState(0)
  const [direction, setDirection] = useState(1)
  const [pageHeight, setPageHeight] = useState(null)
  const pageRef = useRef(null)

  // Volta à primeira página ao trocar de trade.
  useEffect(() => {
    setPage(0)
    setDirection(1)
  }, [trade?.id])

  // Acompanha a altura da página ativa para o flip animar sem salto.
  useLayoutEffect(() => {
    const node = pageRef.current
    if (!node) return undefined
    const sync = () => setPageHeight(node.offsetHeight)
    sync()
    const observer = new ResizeObserver(sync)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const quantOnly = isMetricsOnlyTrade(trade)
  const mindsetChips = buildMindsetChips(trade)
  const setupChips = buildSetupChips(trade)
  const discipline = computeTradeDiscipline(trade)
  const riskReward = getTradeRiskReward(trade)
  const hasLesson = hasText(trade.aprendizado)
  const hasContexto = hasText(trade.contexto)
  const hasExecucao = hasText(trade.execucao)
  const hasStory = hasContexto || hasExecucao || hasLesson
  const bodyParts = [
    hasContexto ? trade.contexto : null,
    hasExecucao ? trade.execucao : null
  ].filter(hasText)

  const handleEdit = () => onEdit(trade)
  const isLong = trade.tipo_operacao === OP_BUY
  const SideArrow = isLong ? ArrowUpRight : ArrowDownRight

  const isClosed = metrics?.isFechado !== false
  const pnl = metrics?.liquido ?? 0
  const pnlTone = !isClosed ? null : pnl > 0 ? 'gain' : pnl < 0 ? 'loss' : null
  const qtd = trade.qtd_contratos != null ? Number(trade.qtd_contratos) : null
  const duration = metrics?.duration && metrics.duration !== 'N/A' ? metrics.duration : null
  const pontos = isClosed && metrics?.pontos != null ? formatPontos(metrics.pontos) : null
  const efficiency = metrics?.efficiency != null ? `${metrics.efficiency}%` : null

  const realizedTone = riskReward.realized
    ? riskReward.realized.value >= 0
      ? 'gain'
      : 'loss'
    : undefined

  const entry = formatPrice(trade.preco_entrada)
  const exit = formatPrice(trade.preco_saida)
  const stop = formatPrice(trade.preco_stop)
  const target = formatPrice(trade.preco_alvo)
  const discScore = !quantOnly && discipline.evaluated ? discipline.score : null
  const discTone = discScore != null ? disciplineTone(discScore) : 'none'

  // Flip de duas faces: diário na frente, métricas atrás.
  const showingMetrics = page === 1
  const flip = () => {
    setDirection(showingMetrics ? -1 : 1)
    setPage(showingMetrics ? 0 : 1)
  }

  const flipButton = (
    <button
      type="button"
      className="jrnl-flip__nav"
      onClick={flip}
      aria-label={showingMetrics ? 'Voltar ao registro' : 'Ver métricas do trade'}
      title={showingMetrics ? 'Voltar ao registro' : 'Ver métricas'}
    >
      {showingMetrics ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
    </button>
  )

  const pages = []

  pages.push({
    id: 'diario',
    label: quantOnly ? 'Registro automático' : 'Registro e Contexto',
    content: (
      <>
        {quantOnly ? (
          <div className="jrnl-quant">
            <span className="jrnl-quant__icon" aria-hidden>
              <NotebookPen size={18} strokeWidth={1.75} />
            </span>
            <div className="jrnl-quant__copy">
              <p className="jrnl-quant__title">Registro automático, sem análise qualitativa.</p>
              <p className="jrnl-quant__hint">
                Adicione setup, contexto e lição aprendida para este trade contar na sua disciplina.
              </p>
            </div>
            <button type="button" className="jrnl-quant__cta" onClick={handleEdit}>
              Completar diário
            </button>
          </div>
        ) : (
          <section className="jrnl-registro" aria-labelledby="jrnl-registro-title">
            <div className="jrnl-registro__head">
              <h3 id="jrnl-registro-title" className="jrnl-registro__label">
                Registro e Contexto
              </h3>
              <div className="jrnl-chips" aria-label="Setup e direção">
                {setupChips.map((chip) => (
                  <span
                    key={chip.key}
                    className={`jrnl-chip jrnl-chip--${chip.variant}`}
                    title={chip.label}
                  >
                    {chip.label}
                  </span>
                ))}
                {trade.tipo_operacao ? (
                  <span className={`jrnl-chip ${isLong ? 'jrnl-chip--long' : 'jrnl-chip--short'}`}>
                    <SideArrow size={12} aria-hidden />
                    {trade.tipo_operacao}
                  </span>
                ) : null}
              </div>
            </div>

            {hasStory ? (
              <div className="jrnl-registro__body">
                {bodyParts.map((part, i) => (
                  <div
                    key={i}
                    className="jrnl-registro__prose markdown-content"
                    dangerouslySetInnerHTML={{ __html: parseMarkdown(part) }}
                  />
                ))}

                {hasLesson ? (
                  <div className="jrnl-registro__lesson">
                    <span className="jrnl-registro__lesson-label">
                      <Lightbulb size={12} aria-hidden />
                      Lição Aprendida
                    </span>
                    <div
                      className="jrnl-registro__prose markdown-content"
                      dangerouslySetInnerHTML={{ __html: parseMarkdown(trade.aprendizado) }}
                    />
                  </div>
                ) : (
                  <button type="button" className="jrnl-add" onClick={handleEdit}>
                    <Plus size={13} aria-hidden />
                    Adicionar lição aprendida
                  </button>
                )}
              </div>
            ) : (
              <button type="button" className="jrnl-add" onClick={handleEdit}>
                <Plus size={13} aria-hidden />
                Escrever o registro deste trade
              </button>
            )}
          </section>
        )}

        {/* Mindset só quando há preenchimento — evita ambiguidade com o CTA CSV */}
        {mindsetChips.length > 0 ? (
          <>
            <div className="jrnl-sep" role="separator" />
            <section className="jrnl-meta" aria-label="Mindset">
              <div className="jrnl-meta__row">
                <span className="jrnl-meta__key">Mindset</span>
                <ul className="jrnl-mindset">
                  {mindsetChips.map((chip) => (
                    <li key={chip.key} className={`jrnl-mindset__chip is-${chip.tone}`}>
                      <span className="jrnl-mindset__dot" aria-hidden />
                      {chip.label}
                    </li>
                  ))}
                </ul>
                {flipButton}
              </div>
            </section>
          </>
        ) : (
          <div className="jrnl-flip__bar">{flipButton}</div>
        )}
      </>
    )
  })

  pages.push({
    id: 'metricas',
    label: 'Execução',
    content: (
      <section className="jrnl-dash" aria-label="Métricas de execução">
        <div className="jrnl-page__head">
          <h3 className="jrnl-label">Execução</h3>
          {flipButton}
        </div>

        {/* Mesa: resultado (R + líquido) × disciplina */}
        <div className="jrnl-desk" role="group" aria-label="Resultado e disciplina">
          <div className={`jrnl-desk__pnl${pnlTone ? ` is-${pnlTone}` : ''}`}>
            <span className={`jrnl-desk__r${realizedTone ? ` is-${realizedTone}` : ''}`}>
              {riskReward.realized?.label ?? '—'}
            </span>
            <span className="jrnl-desk__cash">{isClosed ? formatCurrency(pnl) : 'Em aberto'}</span>
          </div>

          <div
            className={`jrnl-desk__disc jrnl-desk__disc--${discTone}`}
            style={discScore != null ? { '--disc': discScore } : undefined}
            aria-label="Disciplina"
          >
            <div className="jrnl-desk__disc-gauge">
              <span className="jrnl-desk__disc-ring" aria-hidden />
              <strong>{discScore != null ? discScore : '—'}</strong>
            </div>
            <span className="jrnl-desk__disc-label">Disciplina</span>
          </div>
        </div>

        {/* Níveis — grade 2×2 com ar para as labels */}
        <div className="jrnl-tape" role="group" aria-label="Níveis">
          <StatCell label="Entrada" value={entry} emptyLabel="Não definido" />
          <StatCell label="Saída" value={exit} emptyLabel="Não definido" />
          <StatCell label="Stop Loss" value={stop} tone="stop" emptyLabel="Não definido" />
          <StatCell label="Alvo" value={target} tone="target" emptyLabel="Não definido" />
        </div>

        {/* Operacional — 3 + 2, sem esmagar rótulos */}
        <div className="jrnl-blotter" role="group" aria-label="Operacional">
          <div className="jrnl-blotter__row jrnl-blotter__row--3">
            <StatCell label="Pontos" value={pontos} tone={pnlTone || undefined} />
            <StatCell label="Contratos" value={qtd} />
            <StatCell label="Duração" value={duration} emptyLabel="Não definido" />
          </div>
          <div className="jrnl-blotter__row jrnl-blotter__row--2">
            <StatCell
              label="R:R Planejado"
              value={riskReward.planned?.label}
              emptyLabel="Não definido"
            />
            <StatCell label="Eficiência" value={efficiency} emptyLabel="Não definido" />
          </div>
        </div>
      </section>
    )
  })

  const current = pages[showingMetrics ? 1 : 0]

  return (
    <div className="jrnl">
      <div className="jrnl-top">
        <motion.div
          className="jrnl-flip"
          animate={{ height: pageHeight ?? 'auto' }}
          initial={false}
          transition={{ duration: 0.24, ease: [0.32, 0.72, 0, 1] }}
        >
          <div ref={pageRef} className="jrnl-flip__measure">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={current.id}
                className="jrnl-flip__page"
                initial={{ opacity: 0, x: direction > 0 ? 32 : -32 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction > 0 ? -32 : 32 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                drag={showingMetrics ? 'x' : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.12}
                onDragEnd={(_, info) => {
                  if (Math.abs(info.offset.x) > 60) flip()
                }}
              >
                {current.content}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

TradeNarrativeTab.propTypes = {
  trade: PropTypes.object.isRequired,
  metrics: PropTypes.shape({
    liquido: PropTypes.number,
    bruto: PropTypes.number,
    pontos: PropTypes.number,
    isFechado: PropTypes.bool,
    duration: PropTypes.string,
    efficiency: PropTypes.number,
    custosOp: PropTypes.number,
    irrf: PropTypes.number
  }),
  onEdit: PropTypes.func.isRequired
}
