import { Suspense, lazy, Fragment } from 'react'

import { CheckSquare, Loader2, Plus, Trash2, Upload, X } from 'lucide-react'

import TradeCard from '../components/TradeCard'
import TradeCardSkeleton from '../components/TradeCardSkeleton'
import FilterBar from '../components/FilterBar'
import DataFetchError from '../components/DataFetchError'
import DrawdownModeBanner from '../components/DrawdownModeBanner'
import TaxesConfirmModal from '../components/taxes/TaxesConfirmModal'
import { formatDaySummaryLabel, summarizeTradesForDay } from '../utils/diaryDaySummary'
import { formatCurrency } from '../utils'
import { useDiaryPage } from '../hooks/useDiaryPage'
import { useDrawdownMode } from '../hooks/useDrawdownMode'
import './DiaryPage.css'

const TradeModal = lazy(() => import('../components/TradeModal'))
const TradeDetailModal = lazy(() => import('../components/TradeDetailModal'))
const ImportProfitCsvModal = lazy(() => import('../components/ImportProfitCsvModal'))
const DayIrrfChip = lazy(() => import('../components/DayIrrfChip'))
const DayCostsChip = lazy(() => import('../components/DayCostsChip'))
const DayDebriefChip = lazy(() => import('../components/DayDebriefChip'))

import TradeDetailLoader from '../components/TradeDetailLoader'

function ModalLoader() {
  return (
    <div className="modal-overlay modal-loader-overlay">
      <div className="modal-loader-content">
        <div className="spinner modal-loader-spinner" />
        <p className="modal-loader-text">Carregando...</p>
      </div>
    </div>
  )
}

function DiaryPage() {
  const {
    trades,
    isLoading,
    error,
    refreshTrades,
    activeModal,
    selectedTrade,
    isDetailLoading,
    isEditingFromDetail,
    isImportOpen,
    setIsImportOpen,
    filterPresetVersion,
    filterPreset,
    pregaoFiscalByDate,
    handlePregaoFiscalUpdated,
    dayDebriefByDate,
    handleDayDebriefUpdated,
    handleOpenImport,
    handleFilterChange,
    handleClearFilters,
    filteredTrades,
    filtersActive,
    availableAssets,
    availableSetups,
    openDetails,
    openNewForm,
    openEditForm,
    closeAll,
    onSaved,
    onEditSaved,
    handleCloseForm,
    handleDelete,
    handleToggleFavorite,
    isSelectionMode,
    selectedIds,
    selectedCount,
    allFilteredSelected,
    isBulkDeleting,
    bulkConfirmOpen,
    enterSelectionMode,
    exitSelectionMode,
    toggleTradeSelection,
    toggleSelectAll,
    requestBulkDelete,
    cancelBulkDelete,
    confirmBulkDelete,
    visibleTradeGroups,
    hasMoreDiaryTrades,
    shownDiaryTradeCount,
    totalDiaryTradeCount,
    loadMoreDiaryTrades,
    diaryHeaderDateLine,
    newTradeButtonTitle,
    handleImported
  } = useDiaryPage()

  const {
    enabled: drawdownMode,
    setEnabled: setDrawdownMode,
    eligible: drawdownEligible,
    showBanner: showDrawdownBanner,
    dd: drawdownStats,
    diagnosis: drawdownDiagnosis
  } = useDrawdownMode(trades)

  return (
    <div className="app-container">
      <header className="app-header app-header--diary">
        <div className="diary-header-title-block">
          <h1>Diário do Trader</h1>
          <p className="diary-header-subtitle">{diaryHeaderDateLine}</p>
        </div>
        <div className="diary-header-center">
          <FilterBar
            onFilterChange={handleFilterChange}
            availableAssets={availableAssets}
            availableSetups={availableSetups}
            filteredCount={filteredTrades.length}
            totalTradeCount={trades.length}
            filtersActive={filtersActive}
            loading={isLoading}
            filterPresetVersion={filterPresetVersion}
            filterPreset={filterPreset}
          />
        </div>
        <div className="diary-header-actions" role="group" aria-label="Ações do diário">
          {!isSelectionMode && trades.length > 0 && (
            <button
              type="button"
              onClick={enterSelectionMode}
              className="diary-action diary-action--ghost"
              title="Selecionar múltiplos trades para excluir"
              aria-label="Ativar modo de seleção de trades"
              disabled={isLoading}
            >
              <CheckSquare size={16} strokeWidth={2} aria-hidden="true" />
              <span className="diary-action__label">Selecionar</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleOpenImport}
            className="diary-action diary-action--outline"
            title="Importar trades de relatório CSV do Profit Pro"
            aria-label="Importar trades do Profit Pro via arquivo CSV"
            disabled={isLoading}
          >
            <Upload
              className="diary-action__icon diary-action__icon--accent"
              size={16}
              strokeWidth={2.25}
              aria-hidden="true"
            />
            <span className="diary-action__label">Importar Profit</span>
          </button>
          <button
            type="button"
            onClick={openNewForm}
            className="diary-action diary-action--primary"
            title={newTradeButtonTitle}
            aria-label="Registrar novo trade no diário"
            disabled={isLoading}
          >
            <Plus size={17} strokeWidth={2.5} aria-hidden="true" />
            <span className="diary-action__label">Novo Trade</span>
          </button>
        </div>
      </header>

      <main className="diary-main">
        {showDrawdownBanner && (
          <DrawdownModeBanner
            enabled={drawdownMode}
            eligible={drawdownEligible}
            daysInDrawdown={drawdownStats?.daysInCurrentDrawdown ?? undefined}
            drawdownPct={drawdownStats?.currentDrawdownPct ?? undefined}
            diagnosis={drawdownDiagnosis}
            onEnable={() => setDrawdownMode(true)}
            onDisable={() => setDrawdownMode(false)}
          />
        )}

        {isSelectionMode && (
          <div className="diary-selection-bar" role="toolbar" aria-label="Ações de seleção">
            <div className="diary-selection-bar__info">
              <span className="diary-selection-bar__count">
                {selectedCount === 0
                  ? 'Nenhum trade selecionado'
                  : selectedCount === 1
                    ? '1 trade selecionado'
                    : `${selectedCount} trades selecionados`}
              </span>
              <span className="diary-selection-bar__hint">Clique nos cards para selecionar</span>
            </div>
            <div className="diary-selection-bar__actions">
              <button
                type="button"
                className="diary-selection-bar__btn"
                onClick={toggleSelectAll}
                disabled={isBulkDeleting || filteredTrades.length === 0}
              >
                <CheckSquare size={15} aria-hidden="true" />
                {allFilteredSelected
                  ? 'Desmarcar todos'
                  : `Selecionar todos (${filteredTrades.length})`}
              </button>
              <button
                type="button"
                className="diary-selection-bar__btn diary-selection-bar__btn--danger"
                onClick={requestBulkDelete}
                disabled={selectedCount === 0 || isBulkDeleting}
              >
                {isBulkDeleting ? (
                  <Loader2 size={15} className="spin" aria-hidden="true" />
                ) : (
                  <Trash2 size={15} aria-hidden="true" />
                )}
                Excluir{selectedCount > 0 ? ` (${selectedCount})` : ''}
              </button>
              <button
                type="button"
                className="diary-selection-bar__btn diary-selection-bar__btn--ghost"
                onClick={exitSelectionMode}
                disabled={isBulkDeleting}
              >
                <X size={15} aria-hidden="true" />
                Cancelar
              </button>
            </div>
          </div>
        )}

        {isLoading && (
          <div className="trade-list">
            {[1, 2, 3, 4, 5].map((i) => (
              <TradeCardSkeleton key={i} />
            ))}
          </div>
        )}
        {!isLoading && error && (
          <DataFetchError
            title="Não foi possível carregar o diário"
            message={error}
            onRetry={() => void refreshTrades({ notifyOnError: true, showLoading: true })}
          />
        )}

        {!isLoading && !error && trades.length === 0 && (
          <div className="empty-state-container">
            <p className="empty-state-title">Comece pelo primeiro trade</p>
            <p className="empty-state-body">
              O diário é a fonte da verdade: ativo, direção, risco em R e resultado líquido
              alimentam a Performance e o IRPF.
            </p>
            <p className="empty-state-subtext">
              Registre manualmente ou importe do Profit para começar a revisar com dados reais.
            </p>
            <button
              type="button"
              className="diary-empty-cta"
              onClick={openNewForm}
              disabled={isLoading}
            >
              + Novo Trade
            </button>
          </div>
        )}

        {!isLoading && !error && trades.length > 0 && filteredTrades.length === 0 && (
          <div className="empty-filtered-container">
            <p className="empty-state-title">Nenhum trade corresponde aos filtros</p>
            <p className="empty-state-body">
              Ajuste o ativo, o setup, o período ou desative &quot;Somente favoritos&quot; para
              voltar a ver a lista completa.
            </p>
            <button
              type="button"
              className="diary-empty-cta diary-empty-cta--secondary"
              onClick={handleClearFilters}
            >
              Limpar filtros
            </button>
          </div>
        )}

        {!isLoading && !error && trades.length > 0 && filteredTrades.length > 0 && (
          <>
            <div className="trade-list">
              {visibleTradeGroups.map((group) => {
                const count = group.trades.length
                const countLabel = `${count} ${count === 1 ? 'trade' : 'trades'}`
                const daySummary = formatDaySummaryLabel(group.trades)
                const { totalBruto, closed, open, winRate } = summarizeTradesForDay(group.trades)
                const summaryTone =
                  closed === 0
                    ? 'neutral'
                    : totalBruto > 0
                      ? 'gain'
                      : totalBruto < 0
                        ? 'loss'
                        : 'neutral'
                const separatorAria = daySummary
                  ? `${group.dateLabel}, ${countLabel}, ${daySummary}`
                  : `${group.dateLabel}, ${countLabel}`
                return (
                  <Fragment key={group.dateLabel}>
                    <div className="date-separator" aria-label={separatorAria}>
                      <span className="date-separator-icon" aria-hidden="true">
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                          <line x1="16" y1="2" x2="16" y2="6" />
                          <line x1="8" y1="2" x2="8" y2="6" />
                          <line x1="3" y1="10" x2="21" y2="10" />
                        </svg>
                      </span>
                      <span className="date-separator-text">{group.dateLabel}</span>
                      <span className="date-separator-pill" aria-hidden="true">
                        {countLabel}
                      </span>
                      {closed > 0 && (
                        <span
                          className={`date-separator-pill date-separator-pill--${summaryTone}`}
                          aria-hidden="true"
                        >
                          {formatCurrency(totalBruto)}
                        </span>
                      )}
                      {closed > 0 && winRate != null && (
                        <span className="date-separator-pill" aria-hidden="true">
                          {winRate}% acerto
                        </span>
                      )}
                      {closed === 0 && open > 0 && (
                        <span className="date-separator-pill" aria-hidden="true">
                          {open} {open === 1 ? 'aberto' : 'abertos'}
                        </span>
                      )}
                      <div className="date-separator-line" />
                      {group.dateKey ? (
                        <div className="date-separator-chips">
                          <Suspense fallback={null}>
                            <DayDebriefChip
                              dateKey={group.dateKey}
                              debriefRow={dayDebriefByDate[group.dateKey]}
                              onUpdated={handleDayDebriefUpdated}
                            />
                            <DayCostsChip
                              trades={group.trades}
                              dateKey={group.dateKey}
                              pregaoRow={pregaoFiscalByDate[group.dateKey]}
                              onUpdated={handlePregaoFiscalUpdated}
                            />
                            <DayIrrfChip
                              trades={group.trades}
                              dateKey={group.dateKey}
                              pregaoRow={pregaoFiscalByDate[group.dateKey]}
                              onUpdated={handlePregaoFiscalUpdated}
                            />
                          </Suspense>
                        </div>
                      ) : null}
                    </div>
                    {group.trades.map((trade) => (
                      <TradeCard
                        key={trade.id}
                        trade={trade}
                        onOpen={openDetails}
                        onEdit={openEditForm}
                        onToggleFavorite={handleToggleFavorite}
                        selectionMode={isSelectionMode}
                        isSelected={selectedIds.has(trade.id)}
                        onToggleSelect={toggleTradeSelection}
                        drawdownMode={drawdownMode}
                      />
                    ))}
                  </Fragment>
                )
              })}
            </div>

            {hasMoreDiaryTrades && (
              <div className="diary-list-footer">
                <p className="diary-list-footer__meta">
                  Mostrando <strong>{shownDiaryTradeCount}</strong> de{' '}
                  <strong>{totalDiaryTradeCount}</strong> trades
                </p>
                <button
                  type="button"
                  className="diary-list-footer__load-more"
                  onClick={loadMoreDiaryTrades}
                >
                  Carregar mais
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {activeModal === 'form' && (
        <Suspense fallback={<ModalLoader />}>
          <TradeModal
            isOpen={true}
            onClose={handleCloseForm}
            onTradeSaved={isEditingFromDetail ? onEditSaved : onSaved}
            editData={selectedTrade}
          />
        </Suspense>
      )}

      {activeModal === 'detail' && selectedTrade && (
        <Suspense fallback={<TradeDetailLoader />}>
          <TradeDetailModal
            isOpen={true}
            onClose={closeAll}
            trade={selectedTrade}
            onEdit={openEditForm}
            onDelete={handleDelete}
            isLoading={isDetailLoading}
          />
        </Suspense>
      )}

      {isImportOpen && (
        <Suspense fallback={<ModalLoader />}>
          <ImportProfitCsvModal
            isOpen={true}
            onClose={() => setIsImportOpen(false)}
            onImported={handleImported}
          />
        </Suspense>
      )}

      <TaxesConfirmModal
        modal={{
          open: bulkConfirmOpen,
          title: selectedCount === 1 ? 'Excluir 1 trade?' : `Excluir ${selectedCount} trades?`,
          message: `Esta ação é permanente e não pode ser desfeita.\n\nOs trades selecionados serão removidos do Diário, da Performance e do cálculo de IRPF. As imagens de gráfico associadas também serão apagadas.`,
          type: 'danger',
          confirmText: isBulkDeleting
            ? 'Excluindo…'
            : selectedCount === 1
              ? 'Excluir trade'
              : `Excluir ${selectedCount} trades`,
          cancelText: 'Cancelar',
          showCancel: !isBulkDeleting,
          onConfirm: isBulkDeleting ? () => {} : () => void confirmBulkDelete()
        }}
        onCancel={cancelBulkDelete}
      />
    </div>
  )
}

export default DiaryPage
