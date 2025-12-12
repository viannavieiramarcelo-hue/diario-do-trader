/**
 * IPC Handlers for Trades CRUD Operations
 * Handles add, update, get, and delete trade operations
 */

import { ipcMain } from 'electron'
import { ipcResponse, dbRun, dbGet, dbAll } from '../utils/dbHelpers.js'
import { validateTrade, validateTradeId } from '../validation/tradeValidator.js'
import { saveMediaFile, loadMediaFile, markFileForDeletion } from '../mediaManager.js'

/**
 * Registers all trade-related IPC handlers
 * Call this function during app initialization
 */
export function registerTradeHandlers() {
  // ========================================================================
  // Add Trade
  // ========================================================================
  ipcMain.handle('add-trade', async (_, tradeData) => {
    return ipcResponse(
      (async () => {
        // VALIDAÇÃO: Valida dados antes de processar
        const validation = validateTrade(tradeData)

        if (!validation.valid) {
          throw {
            message: 'Erro de validação',
            errors: validation.errors
          }
        }

        // Usa dados sanitizados
        const processedData = { ...validation.sanitized }

        // Processa mídia antes de salvar
        if (tradeData.path_imagem && tradeData.path_imagem.startsWith('data:')) {
          const result = await saveMediaFile(tradeData.path_imagem, 'image')
          if (result.success) {
            processedData.path_imagem = result.path
          }
        }

        if (tradeData.path_video && tradeData.path_video.startsWith('data:')) {
          const result = await saveMediaFile(tradeData.path_video, 'video')
          if (result.success) {
            processedData.path_video = result.path
          }
        }

        const sql = `
          INSERT INTO trades (
            categoria, ativo, tipo_ativo, setup, tipo_operacao, tipo_ordem, tempo_grafico,
            preco_entrada, preco_saida, preco_stop, preco_alvo, qtd_contratos, valor_tick,
            custo_operacional, irrf_descontado, datetime_entrada, datetime_saida,
            path_imagem, path_video, contexto, execucao, aprendizado
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `

        const params = [
          processedData.categoria,
          processedData.ativo,
          processedData.tipo_ativo,
          processedData.setup,
          processedData.tipo_operacao,
          processedData.tipo_ordem,
          processedData.tempo_grafico,
          processedData.preco_entrada,
          processedData.preco_saida,
          processedData.preco_stop,
          processedData.preco_alvo,
          processedData.qtd_contratos,
          processedData.valor_tick,
          processedData.custo_operacional,
          processedData.irrf_descontado,
          processedData.datetime_entrada,
          processedData.datetime_saida,
          processedData.path_imagem,
          processedData.path_video,
          processedData.contexto,
          processedData.execucao,
          processedData.aprendizado
        ]

        const result = await dbRun(sql, params)
        return { data: { id: result.lastID } }
      })()
    )
  })

  // ========================================================================
  // Update Trade
  // ========================================================================
  ipcMain.handle('update-trade', async (_, tradeData) => {
    return ipcResponse(
      (async () => {
        // VALIDAÇÃO: Valida ID
        const idValidation = validateTradeId(tradeData.id)
        if (!idValidation.valid) {
          throw { message: idValidation.error }
        }

        // VALIDAÇÃO: Valida dados
        const validation = validateTrade(tradeData)
        if (!validation.valid) {
          throw {
            message: 'Erro de validação',
            errors: validation.errors
          }
        }

        // Busca trade antigo para comparar paths de mídia
        const oldTrade = await dbGet('SELECT path_imagem, path_video FROM trades WHERE id = ?', [
          tradeData.id
        ])

        const processedData = { ...validation.sanitized }

        // Processa imagem
        if (tradeData.path_imagem && tradeData.path_imagem.startsWith('data:')) {
          const result = await saveMediaFile(tradeData.path_imagem, 'image')
          if (result.success) {
            processedData.path_imagem = result.path
            if (oldTrade?.path_imagem && !oldTrade.path_imagem.startsWith('data:')) {
              await markFileForDeletion(oldTrade.path_imagem)
            }
          }
        } else if (
          !tradeData.path_imagem &&
          oldTrade?.path_imagem &&
          !oldTrade.path_imagem.startsWith('data:')
        ) {
          await markFileForDeletion(oldTrade.path_imagem)
        }

        // Processa vídeo
        if (tradeData.path_video && tradeData.path_video.startsWith('data:')) {
          const result = await saveMediaFile(tradeData.path_video, 'video')
          if (result.success) {
            processedData.path_video = result.path
            if (oldTrade?.path_video && !oldTrade.path_video.startsWith('data:')) {
              await markFileForDeletion(oldTrade.path_video)
            }
          }
        } else if (
          !tradeData.path_video &&
          oldTrade?.path_video &&
          !oldTrade.path_video.startsWith('data:')
        ) {
          await markFileForDeletion(oldTrade.path_video)
        }

        const sql = `
          UPDATE trades SET
            categoria=?, ativo=?, tipo_ativo=?, setup=?, tipo_operacao=?,
            tipo_ordem=?, tempo_grafico=?, preco_entrada=?, preco_saida=?, preco_stop=?,
            preco_alvo=?, qtd_contratos=?, valor_tick=?, custo_operacional=?, irrf_descontado=?,
            datetime_entrada=?, datetime_saida=?, path_imagem=?, path_video=?,
            contexto=?, execucao=?, aprendizado=?
          WHERE id = ?
        `

        const params = [
          processedData.categoria,
          processedData.ativo,
          processedData.tipo_ativo,
          processedData.setup,
          processedData.tipo_operacao,
          processedData.tipo_ordem,
          processedData.tempo_grafico,
          processedData.preco_entrada,
          processedData.preco_saida,
          processedData.preco_stop,
          processedData.preco_alvo,
          processedData.qtd_contratos,
          processedData.valor_tick,
          processedData.custo_operacional,
          processedData.irrf_descontado,
          processedData.datetime_entrada,
          processedData.datetime_saida,
          processedData.path_imagem,
          processedData.path_video,
          processedData.contexto,
          processedData.execucao,
          processedData.aprendizado,
          tradeData.id
        ]

        await dbRun(sql, params)
        return { data: { id: tradeData.id } }
      })()
    )
  })

  // ========================================================================
  // Get All Trades
  // ========================================================================
  ipcMain.handle('get-trades', async () => {
    return ipcResponse(
      (async () => {
        const rows = await dbAll('SELECT * FROM trades ORDER BY datetime_entrada DESC')

        // OTIMIZAÇÃO: Não carrega mídia aqui - retorna apenas flags
        // A mídia é carregada sob demanda via 'get-trade-media'
        const tradesWithFlags = rows.map((trade) => ({
          ...trade,
          // Flags para indicar se há mídia (sem carregar o conteúdo)
          has_image: !!(trade.path_imagem && trade.path_imagem.length > 0),
          has_video: !!(trade.path_video && trade.path_video.length > 0),
          // Remove os paths para não expor caminhos internos
          path_imagem: null,
          path_video: null
        }))

        return { data: tradesWithFlags }
      })()
    )
  })

  // ========================================================================
  // Get Trade Media (Lazy Loading)
  // ========================================================================
  ipcMain.handle('get-trade-media', async (_, { tradeId, type }) => {
    return ipcResponse(
      (async () => {
        if (!tradeId || !['image', 'video'].includes(type)) {
          throw { message: 'Parâmetros inválidos' }
        }

        const column = type === 'image' ? 'path_imagem' : 'path_video'
        const trade = await dbGet(`SELECT ${column} FROM trades WHERE id = ?`, [tradeId])

        if (!trade || !trade[column]) {
          return { data: null }
        }

        // Se for Base64 legado, retorna diretamente
        if (trade[column].startsWith('data:')) {
          return { data: trade[column] }
        }

        // Carrega do filesystem
        const result = await loadMediaFile(trade[column])
        if (result.success) {
          return { data: result.data }
        }

        return { data: null }
      })()
    )
  })

  // ========================================================================
  // Delete Trade
  // ========================================================================
  ipcMain.handle('delete-trade', async (_, tradeId) => {
    return ipcResponse(
      (async () => {
        // VALIDAÇÃO: Valida ID
        const validation = validateTradeId(tradeId)
        if (!validation.valid) {
          throw { message: validation.error }
        }

        // Busca paths de mídia antes de deletar
        const trade = await dbGet('SELECT path_imagem, path_video FROM trades WHERE id = ?', [
          tradeId
        ])

        // Marca arquivos para exclusão
        if (trade?.path_imagem && !trade.path_imagem.startsWith('data:')) {
          await markFileForDeletion(trade.path_imagem)
        }
        if (trade?.path_video && !trade.path_video.startsWith('data:')) {
          await markFileForDeletion(trade.path_video)
        }

        // Deleta trade do banco
        await dbRun('DELETE FROM trades WHERE id = ?', [tradeId])
        return { data: { deleted: tradeId } }
      })()
    )
  })
  // ========================================================================
  // Toggle Favorite
  // ========================================================================
  ipcMain.handle('trade-toggle-favorite', async (_, { id, isFavorite }) => {
    return ipcResponse(
      (async () => {
        const validation = validateTradeId(id)
        if (!validation.valid) throw { message: validation.error }

        await dbRun('UPDATE trades SET is_favorite = ? WHERE id = ?', [isFavorite ? 1 : 0, id])
        return { data: { id, isFavorite } }
      })()
    )
  })
}
