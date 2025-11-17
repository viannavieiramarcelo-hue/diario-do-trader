// src/preload/index.js
import { contextBridge, ipcRenderer } from 'electron'

const api = {
  addTrade: (tradeData) => ipcRenderer.invoke('add-trade', tradeData),
  updateTrade: (tradeData) => ipcRenderer.invoke('update-trade', tradeData),
  getTrades: () => ipcRenderer.invoke('get-trades'),
  deleteTrade: (tradeId) => ipcRenderer.invoke('delete-trade', tradeId),
  imageToBase64: (filePath) => ipcRenderer.invoke('image-to-base64', filePath)
}

try {
  contextBridge.exposeInMainWorld('api', api)
} catch (error) {
  console.error(error)
}