/**
 * IPC Handlers para importação de relatórios externos.
 *
 * Por ora suporta apenas Profit Pro (Nelogica). Estrutura modular permite
 * adicionar outras corretoras no futuro mantendo a mesma camada de UI.
 */

import { ipcMain, dialog, BrowserWindow } from 'electron'
import { ipcResponse } from '../utils/dbHelpers.js'
import { parseProfitCsvFile } from '../import/profitCsvParser.js'
import { annotateDuplicates, bulkInsertTrades } from '../import/profitCsvImporter.js'

export function registerImportHandlers() {
  // ========================================================================
  // Selecionar arquivo CSV
  // ========================================================================
  ipcMain.handle('import:select-csv', async (event) => {
    return ipcResponse(
      (async () => {
        const focusedWindow = BrowserWindow.fromWebContents(event.sender)
        const dialogOptions = {
          title: 'Selecione o relatório CSV do Profit Pro',
          properties: ['openFile'],
          filters: [
            { name: 'CSV do Profit', extensions: ['csv'] },
            { name: 'Todos os arquivos', extensions: ['*'] }
          ]
        }
        const result = focusedWindow
          ? await dialog.showOpenDialog(focusedWindow, dialogOptions)
          : await dialog.showOpenDialog(dialogOptions)

        if (result.canceled || result.filePaths.length === 0) {
          return { data: { filePath: null } }
        }
        return { data: { filePath: result.filePaths[0] } }
      })()
    )
  })

  // ========================================================================
  // Parse + anti-duplicidade (preview)
  // ========================================================================
  ipcMain.handle('import:parse-profit-csv', async (_, filePath) => {
    return ipcResponse(
      (async () => {
        if (!filePath || typeof filePath !== 'string') {
          throw { message: 'Caminho do arquivo inválido' }
        }

        const parseResult = await parseProfitCsvFile(filePath)

        if (parseResult.headerMissing) {
          throw {
            message:
              'Não consegui identificar o cabeçalho do CSV. Verifique se o arquivo é um relatório do Profit Pro.'
          }
        }

        // Marca duplicatas consultando o banco
        const annotated = await annotateDuplicates(parseResult.trades)

        return {
          data: {
            trades: annotated,
            skipped: parseResult.skipped,
            accountMeta: parseResult.accountMeta,
            totalDetected: parseResult.trades.length,
            totalSkipped: parseResult.skipped.length
          }
        }
      })()
    )
  })

  // ========================================================================
  // Bulk import (transação)
  // ========================================================================
  ipcMain.handle('import:bulk-create', async (_, trades) => {
    return ipcResponse(
      (async () => {
        if (!Array.isArray(trades) || trades.length === 0) {
          throw { message: 'Nenhum trade fornecido para importação' }
        }

        const result = await bulkInsertTrades(trades)

        if (result.failed.length > 0) {
          // Nenhum foi inserido (transação foi abortada antes de começar)
          throw {
            message: `${result.failed.length} trade(s) falharam na validação. Nada foi importado.`,
            errors: result.failed
          }
        }

        return {
          data: {
            inserted: result.inserted,
            ids: result.ids
          }
        }
      })()
    )
  })
}
