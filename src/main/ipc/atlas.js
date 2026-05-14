import { ipcMain } from 'electron'
import logger from '../logger.js'
import { ipcResponse } from '../utils/dbHelpers.js'
import { analyzeTradeNarrative, generateWeeklyReport, chatWithAtlas } from '../llmService.js'

export function registerAtlasHandlers() {
  /**
   * Endpoint para analisar uma narrativa livre e extrair os dados estruturados do trade
   */
  ipcMain.handle('atlas-analyze-trade', async (_, narrativa) => {
    return ipcResponse(
      (async () => {
        logger.info('Solicitando análise ATLAS via LLM...')
        const result = await analyzeTradeNarrative(narrativa)
        return { data: result }
      })()
    )
  })

  ipcMain.handle('atlas-generate-weekly-report', async (_, statsPayload) => {
    return ipcResponse(
      (async () => {
        logger.info('Solicitando Relatório Semanal ATLAS...')
        const result = await generateWeeklyReport(statsPayload)
        return { data: result }
      })()
    )
  })

  ipcMain.handle('atlas-chat', async (_, { message, history, contextData }) => {
    return ipcResponse(
      (async () => {
        logger.info('Nova mensagem pro ATLAS Chat...')
        const result = await chatWithAtlas(message, history, contextData)
        return { data: result }
      })()
    )
  })

  logger.info('✓ Handlers do ATLAS (IA) registrados')
}
