/**
 * IPC Handlers for Settings and Backup Operations
 *
 * Handles user preferences, backup folder selection, export/import, and database clearing.
 *
 * @module ipc/settings
 */

import { ipcMain, dialog, app } from 'electron'
import logger from '../logger.js'
import { ipcResponse } from '../utils/dbHelpers.js'
import {
  getPreference,
  setPreference,
  getAllPreferences,
  deletePreference,
  resetAllPreferences
} from '../database/userPreferences.js'
import {
  exportFullBackup,
  importFullBackup,
  clearDatabase,
  createFullBackup,
  listBackups,
  getBackupStats,
  getBackupDirectory
} from '../database/backupSystem.js'

/**
 * Helper: Copy directory recursively
 */
async function copyDirectoryRecursive(src, dest) {
  const fs = await import('fs/promises')
  const fsSync = await import('fs')
  const path = await import('path')
  
  await fs.default.mkdir(dest, { recursive: true })
  const entries = await fs.default.readdir(src, { withFileTypes: true })
  
  for (const entry of entries) {
    const srcPath = path.default.join(src, entry.name)
    const destPath = path.default.join(dest, entry.name)
    
    if (entry.isDirectory()) {
      await copyDirectoryRecursive(srcPath, destPath)
    } else {
      await fs.default.copyFile(srcPath, destPath)
    }
  }
}

/**
 * Registers all settings-related IPC handlers
 */
export function registerSettingsHandlers() {
  // ========================================================================
  // PREFERENCES
  // ========================================================================

  /**
   * Get a specific preference
   */
  ipcMain.handle('settings-get', async (_, key) => {
    return ipcResponse(
      (async () => {
        const value = await getPreference(key)
        return { data: value }
      })()
    )
  })

  /**
   * Set a preference
   */
  ipcMain.handle('settings-set', async (_, { key, value }) => {
    return ipcResponse(
      (async () => {
        await setPreference(key, value)
        return { key, value }
      })()
    )
  })

  /**
   * Get all preferences
   */
  ipcMain.handle('settings-get-all', async () => {
    return ipcResponse(
      (async () => {
        const prefs = await getAllPreferences()
        return prefs
      })()
    )
  })

  /**
   * Reset all preferences to defaults
   */
  ipcMain.handle('settings-reset', async () => {
    return ipcResponse(
      (async () => {
        await resetAllPreferences()
        return { message: 'Preferências resetadas' }
      })()
    )
  })

  // ========================================================================
  // BACKUP FOLDER SELECTION
  // ========================================================================

  /**
   * Open dialog to select backup folder
   * Returns both old and new paths for migration decision by frontend
   */
  ipcMain.handle('settings-select-backup-folder', async () => {
    try {
      // Get current path before changing
      const oldPath = await getBackupDirectory()
      
      const result = await dialog.showOpenDialog({
        title: 'Escolher pasta para backups',
        properties: ['openDirectory', 'createDirectory'],
        buttonLabel: 'Selecionar'
      })

      if (result.canceled) {
        return { success: false, canceled: true }
      }

      const newPath = result.filePaths[0]

      // If same path, no migration needed
      if (newPath === oldPath) {
        return { success: true, data: newPath, noChange: true }
      }

      // Return both paths for migration decision
      // Frontend will call settings-confirm-backup-folder after migration
      return {
        success: true,
        oldPath,
        newPath,
        needsMigration: true
      }
    } catch (error) {
      logger.error('Erro ao selecionar pasta de backup:', error)
      return {
        success: false,
        error: error.message
      }
    }
  })

  /**
   * Confirm backup folder change after migration decision
   */
  ipcMain.handle('settings-confirm-backup-folder', async (_, newPath) => {
    try {
      await setPreference('backup_location', newPath)
      logger.info(`✓ Pasta de backup alterada: ${newPath}`)
      return { success: true, data: newPath }
    } catch (error) {
      logger.error('Erro ao confirmar pasta de backup:', error)
      return { success: false, error: error.message }
    }
  })

  /**
   * Migrate backups from old to new location
   */
  ipcMain.handle('settings-migrate-backups', async (_, { oldPath, newPath, action }) => {
    try {
      const fs = await import('fs/promises')
      const fsSync = await import('fs')
      const path = await import('path')

      // List backups in old location
      if (!fsSync.default.existsSync(oldPath)) {
        return { success: true, moved: 0, deleted: 0 }
      }

      const entries = await fs.default.readdir(oldPath, { withFileTypes: true })
      const backups = entries.filter(e => e.name.startsWith('diario_backup_'))

      let moved = 0
      let deleted = 0

      if (action === 'move') {
        // Move backups to new location
        if (!fsSync.default.existsSync(newPath)) {
          await fs.default.mkdir(newPath, { recursive: true })
        }

        for (const backup of backups) {
          const srcPath = path.default.join(oldPath, backup.name)
          const destPath = path.default.join(newPath, backup.name)
          
          if (backup.isDirectory()) {
            await copyDirectoryRecursive(srcPath, destPath)
            await fs.default.rm(srcPath, { recursive: true, force: true })
          } else {
            await fs.default.copyFile(srcPath, destPath)
            await fs.default.unlink(srcPath)
          }
          moved++
        }
        logger.info(`✓ ${moved} backups movidos para ${newPath}`)
      } else if (action === 'delete') {
        // Delete old backups
        for (const backup of backups) {
          const fullPath = path.default.join(oldPath, backup.name)
          if (backup.isDirectory()) {
            await fs.default.rm(fullPath, { recursive: true, force: true })
          } else {
            await fs.default.unlink(fullPath)
          }
          deleted++
        }
        logger.info(`✓ ${deleted} backups antigos excluídos`)
      }
      // action === 'keep' does nothing

      return { success: true, moved, deleted }
    } catch (error) {
      logger.error('Erro ao migrar backups:', error)
      return { success: false, error: error.message }
    }
  })

  /**
   * Get current backup folder
   */
  ipcMain.handle('settings-get-backup-folder', async () => {
    return ipcResponse(
      (async () => {
        const location = await getBackupDirectory()
        return { data: location }
      })()
    )
  })

  // ========================================================================
  // EXPORT / IMPORT
  // ========================================================================

  /**
   * Export full backup to ZIP (opens save dialog)
   */
  ipcMain.handle('backup-export-full', async () => {
    try {
      const result = await exportFullBackup()
      return result
    } catch (error) {
      logger.error('Erro ao exportar backup:', error)
      return {
        success: false,
        error: error.message
      }
    }
  })

  /**
   * Import backup from ZIP (opens open dialog)
   */
  ipcMain.handle('backup-import-full', async () => {
    try {
      const result = await importFullBackup()
      return result
    } catch (error) {
      logger.error('Erro ao importar backup:', error)
      return {
        success: false,
        error: error.message
      }
    }
  })

  // ========================================================================
  // DATABASE MANAGEMENT
  // ========================================================================

  /**
   * Clear all database records (creates safety backup first)
   */
  ipcMain.handle('database-clear', async () => {
    try {
      const result = await clearDatabase()
      return result
    } catch (error) {
      logger.error('Erro ao limpar base de dados:', error)
      return {
        success: false,
        error: error.message
      }
    }
  })

  /**
   * Create manual full backup (with media)
   */
  ipcMain.handle('backup-create-full', async () => {
    try {
      const result = await createFullBackup()
      return result
    } catch (error) {
      logger.error('Erro ao criar backup completo:', error)
      return {
        success: false,
        error: error.message
      }
    }
  })

  /**
   * List all backups (both simple and full)
   */
  ipcMain.handle('backup-list-all', async () => {
    return ipcResponse(
      (async () => {
        const backups = await listBackups()
        return { data: backups }
      })()
    )
  })

  /**
   * Get backup system statistics
   */
  ipcMain.handle('backup-get-stats', async () => {
    return ipcResponse(
      (async () => {
        const stats = await getBackupStats()
        return stats
      })()
    )
  })

  /**
   * Restart application
   */
  ipcMain.handle('app-restart', () => {
    app.relaunch()
    app.exit()
  })

  logger.info('✓ Handlers de configurações registrados')
}
