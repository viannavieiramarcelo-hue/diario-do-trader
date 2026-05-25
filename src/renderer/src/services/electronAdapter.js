/**
 * Adapter Electron — delega para `window.api` exposto pelo preload.
 */

function requireWindowApi() {
  if (typeof window === 'undefined' || !window.api) {
    throw new Error(
      'window.api indisponível. Execute via Electron (npm run dev) para acessar o backend local.'
    )
  }
  return window.api
}

export const electronAdapter = {
  get addTrade() {
    return requireWindowApi().addTrade
  },
  get updateTrade() {
    return requireWindowApi().updateTrade
  },
  get getTrades() {
    return requireWindowApi().getTrades
  },
  get getDistinctSetups() {
    return requireWindowApi().getDistinctSetups
  },
  get deleteTrade() {
    return requireWindowApi().deleteTrade
  },
  get toggleFavorite() {
    return requireWindowApi().toggleFavorite
  },
  get getTradeMedia() {
    return requireWindowApi().getTradeMedia
  },
  get openImageInEditor() {
    return requireWindowApi().openImageInEditor
  },
  get runGarbageCollector() {
    return requireWindowApi().runGarbageCollector
  },
  get getMediaStats() {
    return requireWindowApi().getMediaStats
  },
  get backup() {
    return requireWindowApi().backup
  },
  get pregaoFiscal() {
    return requireWindowApi().pregaoFiscal
  },
  get fiscal() {
    return requireWindowApi().fiscal
  },
  get settings() {
    return requireWindowApi().settings
  },
  get app() {
    return requireWindowApi().app
  },
  get atlas() {
    return requireWindowApi().atlas
  },
  get imports() {
    return requireWindowApi().imports
  },
  get log() {
    return requireWindowApi().log
  }
}
