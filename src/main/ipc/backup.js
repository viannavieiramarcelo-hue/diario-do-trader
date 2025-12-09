/**
 * IPC Handlers for Backup System
 * Handles backup creation, listing, restoration, and verification
 */

import { ipcMain } from 'electron'
import { ipcResponse } from '../utils/dbHelpers.js'
import {
  createBackup,
  listBackups,
  restoreBackup,
  verifyBackupIntegrity,
  getBackupStats
} from '../database/backupSystem.js'

/**
 * Registers all backup-related IPC handlers
 * Call this function during app initialization
 */
export function registerBackupHandlers() {
  // Create a new backup
  ipcMain.handle('backup-create', async () => {
    return ipcResponse(createBackup())
  })

  // List all available backups
  ipcMain.handle('backup-list', async () => {
    return ipcResponse(
      (async () => {
        const backups = await listBackups()
        return { data: backups }
      })()
    )
  })

  // Restore from a backup
  ipcMain.handle('backup-restore', async (_, backupPath) => {
    return ipcResponse(restoreBackup(backupPath))
  })

  // Verify backup integrity
  ipcMain.handle('backup-verify', async (_, backupPath) => {
    return ipcResponse(verifyBackupIntegrity(backupPath))
  })

  // Get backup statistics
  ipcMain.handle('backup-stats', async () => {
    return ipcResponse(
      (async () => {
        const stats = await getBackupStats()
        return { data: stats }
      })()
    )
  })
}
