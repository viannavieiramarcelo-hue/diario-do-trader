/**
 * IPC Handlers for Trades CRUD Operations
 * Handles add, update, get, and delete trade operations
 */

import { ipcMain } from 'electron'
import { ipcResponse, dbRun, dbGet, dbAll } from '../utils/dbHelpers.js'
import { PATHS } from '../mediaManager.js'
import { join } from 'path'
import { spawn } from 'child_process'
import { validateTrade, validateTradeId } from '../validation/tradeValidator.js'
import {
  saveMediaFile,
  markFileForDeletion,
  toLocalMediaUrl,
  normalizeMediaPathForDb
} from '../mediaManager.js'
import {
  recalculatePregaoForTrade,
  recalculatePregaoFiscal,
  extractDateKeyFromTrade
} from '../services/pregaoFiscalService.js'

/**
 * Snapshot de 1R (R$) e pontos até o stop, alinhado ao renderer (|Δpreço| × tick × qtd).
 * @param {object} trade - Dados já sanitizados (números)
 * @returns {{ risco_planejado_brl: number|null, risco_pts_ate_stop: number|null }}
 */
function computePlannedRiskSnapshot(trade) {
  const pe = Number(trade.preco_entrada)
  const rawStop = trade.preco_stop
  const ps = rawStop === null || rawStop === undefined || rawStop === '' ? NaN : Number(rawStop)
  const q = Number(trade.qtd_contratos)
  const tick = Number(trade.valor_tick)

  if (
    !Number.isFinite(pe) ||
    !Number.isFinite(ps) ||
    ps <= 0 ||
    !Number.isFinite(q) ||
    q <= 0 ||
    !Number.isFinite(tick) ||
    tick <= 0
  ) {
    return { risco_planejado_brl: null, risco_pts_ate_stop: null }
  }

  const pts = Math.abs(pe - ps)
  const brl = Math.round(pts * tick * q * 100) / 100
  return { risco_planejado_brl: brl, risco_pts_ate_stop: pts }
}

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
        const snap = computePlannedRiskSnapshot(processedData)
        processedData.risco_planejado_brl = snap.risco_planejado_brl
        processedData.risco_pts_ate_stop = snap.risco_pts_ate_stop

        // Processa mídia antes de salvar
        if (tradeData.path_imagem && tradeData.path_imagem.startsWith('data:')) {
          const result = await saveMediaFile(tradeData.path_imagem, 'image')
          if (!result.success) {
            throw { message: result.error || 'Falha ao salvar a imagem do trade.' }
          }
          processedData.path_imagem = result.path
        }

        if (tradeData.path_video && tradeData.path_video.startsWith('data:')) {
          const result = await saveMediaFile(tradeData.path_video, 'video')
          if (!result.success) {
            throw { message: result.error || 'Falha ao salvar o vídeo do trade.' }
          }
          processedData.path_video = result.path
        }

        const sql = `
          INSERT INTO trades (
            categoria, ativo, tipo_ativo, setup, tipo_operacao, tipo_ordem, tempo_grafico,
            preco_entrada, preco_saida, preco_stop, preco_alvo, qtd_contratos, valor_tick,
            custo_operacional, irrf_descontado, datetime_entrada, datetime_saida,
            path_imagem, path_video, contexto, execucao, aprendizado, seguiu_plano,
            estado_emocional, nota_execucao, contexto_mercado, narrativa_bruta, atlas_analysis, modelo_al_brooks, mfe, mae,
            risco_planejado_brl, risco_pts_ate_stop
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
          processedData.seguiu_plano ?? null,
          processedData.estado_emocional ?? null,
          processedData.nota_execucao ?? null,
          processedData.contexto_mercado ?? null,
          processedData.narrativa_bruta ?? null,
          processedData.atlas_analysis ?? null,
          processedData.modelo_al_brooks ?? null,
          processedData.mfe ?? null,
          processedData.mae ?? null,
          processedData.risco_planejado_brl ?? null,
          processedData.risco_pts_ate_stop ?? null
        ]

        const result = await dbRun(sql, params)
        await recalculatePregaoForTrade(processedData)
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

        // Busca trade antigo para comparar paths de mídia e data do pregão
        const oldTrade = await dbGet(
          'SELECT path_imagem, path_video, datetime_entrada FROM trades WHERE id = ?',
          [tradeData.id]
        )

        const processedData = { ...validation.sanitized }
        const snap = computePlannedRiskSnapshot(processedData)
        processedData.risco_planejado_brl = snap.risco_planejado_brl
        processedData.risco_pts_ate_stop = snap.risco_pts_ate_stop

        tradeData.path_imagem = normalizeMediaPathForDb(tradeData.path_imagem)
        tradeData.path_video = normalizeMediaPathForDb(tradeData.path_video)
        processedData.path_imagem = normalizeMediaPathForDb(processedData.path_imagem)
        processedData.path_video = normalizeMediaPathForDb(processedData.path_video)

        // Processa imagem
        if (tradeData.path_imagem && tradeData.path_imagem.startsWith('data:')) {
          const result = await saveMediaFile(tradeData.path_imagem, 'image')
          if (!result.success) {
            throw { message: result.error || 'Falha ao salvar a imagem do trade.' }
          }
          processedData.path_imagem = result.path
          if (oldTrade?.path_imagem && !oldTrade.path_imagem.startsWith('data:')) {
            await markFileForDeletion(oldTrade.path_imagem)
          }
        } else if (tradeData.path_imagem === '' || tradeData.path_imagem === false) {
          if (oldTrade?.path_imagem && !oldTrade.path_imagem.startsWith('data:')) {
            await markFileForDeletion(oldTrade.path_imagem)
          }
          processedData.path_imagem = null
        } else if (tradeData.path_imagem && !tradeData.path_imagem.startsWith('data:')) {
          processedData.path_imagem = tradeData.path_imagem
        } else if (
          (tradeData.path_imagem == null || tradeData.path_imagem === undefined) &&
          oldTrade?.path_imagem
        ) {
          processedData.path_imagem = oldTrade.path_imagem
        }

        // Processa vídeo
        if (tradeData.path_video && tradeData.path_video.startsWith('data:')) {
          const result = await saveMediaFile(tradeData.path_video, 'video')
          if (!result.success) {
            throw { message: result.error || 'Falha ao salvar o vídeo do trade.' }
          }
          processedData.path_video = result.path
          if (oldTrade?.path_video && !oldTrade.path_video.startsWith('data:')) {
            await markFileForDeletion(oldTrade.path_video)
          }
        } else if (tradeData.path_video === '' || tradeData.path_video === false) {
          if (oldTrade?.path_video && !oldTrade.path_video.startsWith('data:')) {
            await markFileForDeletion(oldTrade.path_video)
          }
          processedData.path_video = null
        } else if (tradeData.path_video && !tradeData.path_video.startsWith('data:')) {
          processedData.path_video = tradeData.path_video
        } else if (
          (tradeData.path_video == null || tradeData.path_video === undefined) &&
          oldTrade?.path_video
        ) {
          processedData.path_video = oldTrade.path_video
        }

        const sql = `
          UPDATE trades SET
            categoria=?, ativo=?, tipo_ativo=?, setup=?, tipo_operacao=?,
            tipo_ordem=?, tempo_grafico=?, preco_entrada=?, preco_saida=?, preco_stop=?,
            preco_alvo=?, qtd_contratos=?, valor_tick=?, custo_operacional=?, irrf_descontado=?,
            datetime_entrada=?, datetime_saida=?, path_imagem=?, path_video=?,
            contexto=?, execucao=?, aprendizado=?, seguiu_plano=?, estado_emocional=?, nota_execucao=?, contexto_mercado=?,
            narrativa_bruta=?, atlas_analysis=?, modelo_al_brooks=?, mfe=?, mae=?,
            risco_planejado_brl=?, risco_pts_ate_stop=?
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
          processedData.seguiu_plano ?? null,
          processedData.estado_emocional ?? null,
          processedData.nota_execucao ?? null,
          processedData.contexto_mercado ?? null,
          processedData.narrativa_bruta ?? null,
          processedData.atlas_analysis ?? null,
          processedData.modelo_al_brooks ?? null,
          processedData.mfe ?? null,
          processedData.mae ?? null,
          processedData.risco_planejado_brl ?? null,
          processedData.risco_pts_ate_stop ?? null,
          tradeData.id
        ]

        await dbRun(sql, params)

        const oldDateKey = extractDateKeyFromTrade(oldTrade)
        const newDateKey = extractDateKeyFromTrade(processedData)
        await recalculatePregaoForTrade(processedData)
        if (oldDateKey && oldDateKey !== newDateKey) {
          await recalculatePregaoFiscal(oldDateKey)
        }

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

        const stored = trade[column]

        // Base64 legado (trades antigos)
        if (stored.startsWith('data:')) {
          return { data: stored }
        }

        // Arquivo no disco — usa protocolo local-media (evita data URLs gigantes)
        return { data: toLocalMediaUrl(stored) }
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

        // Busca paths de mídia e data antes de deletar
        const trade = await dbGet(
          'SELECT path_imagem, path_video, datetime_entrada FROM trades WHERE id = ?',
          [tradeId]
        )

        // Marca arquivos para exclusão
        if (trade?.path_imagem && !trade.path_imagem.startsWith('data:')) {
          await markFileForDeletion(trade.path_imagem)
        }
        if (trade?.path_video && !trade.path_video.startsWith('data:')) {
          await markFileForDeletion(trade.path_video)
        }

        const dateKey = extractDateKeyFromTrade(trade)

        // Deleta trade do banco
        await dbRun('DELETE FROM trades WHERE id = ?', [tradeId])

        if (dateKey) await recalculatePregaoFiscal(dateKey)

        return { data: { deleted: tradeId } }
      })()
    )
  })
  // ========================================================================
  // Get Distinct Setups (para autocomplete)
  // ========================================================================
  // Devolve os setups mais usados pelo trader, ordenados por frequência,
  // para alimentar o autocomplete do campo "Setup / Estratégia" e padronizar
  // a taxonomia (evita "H2", "h2", "H 2" virarem buckets distintos nas stats).
  ipcMain.handle('trades-get-distinct-setups', async () => {
    return ipcResponse(
      (async () => {
        const rows = await dbAll(
          `SELECT TRIM(setup) AS setup, COUNT(*) AS count
           FROM trades
           WHERE setup IS NOT NULL AND TRIM(setup) != ''
           GROUP BY UPPER(TRIM(setup))
           ORDER BY count DESC, setup ASC
           LIMIT 50`
        )
        return { data: rows.map((r) => ({ value: r.setup, count: r.count })) }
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

  // ========================================================================
  // Open Image in External Editor (Paint)
  // ========================================================================
  ipcMain.handle('open-image-in-editor', async (_, tradeId) => {
    return ipcResponse(
      (async () => {
        const validation = validateTradeId(tradeId)
        if (!validation.valid) throw { message: validation.error }

        const trade = await dbGet('SELECT path_imagem FROM trades WHERE id = ?', [tradeId])

        if (!trade || !trade.path_imagem) {
          throw { message: 'Trade não possui imagem' }
        }

        // Se for Base64 legado, não podemos abrir no editor externo
        if (trade.path_imagem.startsWith('data:')) {
          throw { message: 'Imagens em formato legado não suportam edição externa' }
        }

        // Monta o caminho completo do arquivo
        const fullPath = join(PATHS.MEDIA_BASE_DIR, trade.path_imagem)

        // Abre o Paint e aguarda o fechamento para permitir refresh automático
        return new Promise((resolve, reject) => {
          try {
            const paintProcess = spawn('mspaint', [fullPath], {
              stdio: 'ignore'
            })

            paintProcess.on('close', () => {
              // Paint fechou - retorna sucesso para que o renderer recarregue a imagem
              resolve({ data: { opened: true, closed: true } })
            })

            paintProcess.on('error', (error) => {
              reject({ message: `Erro ao abrir Paint: ${error.message}` })
            })
          } catch (error) {
            reject({ message: `Erro ao abrir Paint: ${error.message}` })
          }
        })
      })()
    )
  })
}
