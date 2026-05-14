import { useMemo } from 'react'
import PropTypes from 'prop-types'
import { CheckCircle2, RefreshCcw } from 'lucide-react'
import useStatsReview from '../hooks/useStatsReview'
import './StatsReviewChip.css'

/**
 * Chip de "Estado de Revisão" exibido no header da Página de Performance.
 *
 * Mostra:
 *  - Quantos dias desde a última revisão marcada.
 *  - Quantos trades foram adicionados desde então (compara `created_at` /
 *    `datetime_entrada` com lastReviewedAt).
 *  - Botão "Marcar como revisada" — persiste timestamp.
 *
 * Se nunca foi marcado, mostra estado "primeira revisão pendente".
 *
 * @param {Array} trades — Lista completa de trades carregados (não filtrada).
 */
function StatsReviewChip({ trades }) {
  const { lastReviewedAt, markAsReviewed, loaded } = useStatsReview()

  const summary = useMemo(() => {
    if (!loaded) {
      return { state: 'loading', label: '…' }
    }

    const now = new Date()

    if (!lastReviewedAt) {
      const totalTrades = Array.isArray(trades) ? trades.length : 0
      return {
        state: 'never',
        label: totalTrades > 0 ? 'Sem revisão registrada' : 'Sem trades para revisar',
        title:
          totalTrades > 0
            ? `Marque como revisada quando terminar a leitura da página para acompanhar quanto material novo entrou desde então.`
            : 'Adicione operações no diário para começar.',
        // H0.3: só pede ação quando há matéria-prima para revisar
        showActionButton: totalTrades > 0
      }
    }

    const msPerDay = 24 * 60 * 60 * 1000
    const daysSince = Math.floor((now.getTime() - lastReviewedAt.getTime()) / msPerDay)

    // Conta trades adicionados após o lastReviewedAt
    let newTrades = 0
    if (Array.isArray(trades) && trades.length > 0) {
      for (const t of trades) {
        const raw = t.created_at || t.datetime_entrada
        if (!raw) continue
        const d = new Date(String(raw).replace(' ', 'T'))
        if (!Number.isNaN(d.getTime()) && d > lastReviewedAt) {
          newTrades += 1
        }
      }
    }

    const dayPart =
      daysSince <= 0
        ? 'hoje'
        : daysSince === 1
          ? 'há 1 dia'
          : daysSince < 7
            ? `há ${daysSince} dias`
            : daysSince < 30
              ? `há ${Math.floor(daysSince / 7)}sem`
              : `há ${Math.floor(daysSince / 30)}mês`

    const newPart =
      newTrades === 0
        ? 'sem trades novos'
        : newTrades === 1
          ? '1 trade novo'
          : `${newTrades} trades novos`

    let tone = 'ok'
    if (daysSince > 7) tone = 'warn'
    if (daysSince > 14 && newTrades > 5) tone = 'alert'

    // H0.3: o botão só faz sentido quando há razão para revisar de novo
    const showActionButton = daysSince > 7 || newTrades >= 3

    return {
      state: 'reviewed',
      label: `Revisado ${dayPart} · ${newPart}`,
      title: `Última revisão: ${lastReviewedAt.toLocaleString('pt-BR', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      })}.\n${newTrades} trade(s) adicionado(s) desde então.`,
      tone,
      newTrades,
      showActionButton
    }
  }, [lastReviewedAt, loaded, trades])

  if (!loaded) return null

  return (
    <div
      className={`stats-review-chip stats-review-chip--${summary.state} ${
        summary.tone ? `stats-review-chip--${summary.tone}` : ''
      }`}
      title={summary.title}
    >
      {summary.state === 'reviewed' ? (
        <CheckCircle2 size={13} className="stats-review-chip__icon" aria-hidden />
      ) : (
        <RefreshCcw size={13} className="stats-review-chip__icon" aria-hidden />
      )}
      <span className="stats-review-chip__label">{summary.label}</span>
      {summary.showActionButton && (
        <button
          type="button"
          className="stats-review-chip__btn"
          onClick={markAsReviewed}
          aria-label="Marcar como revisada"
          title="Marcar como revisada agora"
        >
          Marcar revisada
        </button>
      )}
    </div>
  )
}

StatsReviewChip.propTypes = {
  trades: PropTypes.array
}

export default StatsReviewChip
