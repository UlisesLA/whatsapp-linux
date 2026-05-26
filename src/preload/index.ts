import { contextBridge, ipcRenderer } from 'electron'
import { join } from 'path'
import { IPC } from '../shared/constants'
import type { ElectronAPI, NotificationPayload } from '../shared/types'

// Compute the webview preload path locally — no IPC needed.
// __dirname here is out/preload/ at runtime.
const webviewPreloadPath = `file://${join(__dirname, 'webview.js')}`

const electronAPI: ElectronAPI = {
  webviewPreloadPath,
  version: '1.0.0',

  minimizeWindow: () => ipcRenderer.send(IPC.WINDOW_MINIMIZE),
  maximizeWindow: () => ipcRenderer.send(IPC.WINDOW_MAXIMIZE),
  closeWindow: () => ipcRenderer.send(IPC.WINDOW_CLOSE),
  isMaximized: () => ipcRenderer.invoke(IPC.WINDOW_IS_MAXIMIZED) as Promise<boolean>,

  showNativeNotification: (payload: NotificationPayload) => {
    ipcRenderer.send(IPC.SHOW_NOTIFICATION, payload)
  },
  toggleMute: () => ipcRenderer.invoke(IPC.MUTE_TOGGLE) as Promise<boolean>,
  isMuted: () => ipcRenderer.invoke(IPC.GET_MUTED) as Promise<boolean>,

  openDownloadFolder: () => ipcRenderer.send(IPC.OPEN_DOWNLOAD_FOLDER),
  setDownloadPath: (path: string) =>
    ipcRenderer.invoke(IPC.SET_DOWNLOAD_PATH, path) as Promise<void>,
  getDownloadPath: () =>
    ipcRenderer.invoke(IPC.GET_DOWNLOAD_PATH) as Promise<string>,

  setBadgeCount: (count: number) => ipcRenderer.send(IPC.SET_BADGE_COUNT, count),

  onFocusWindow: (cb: () => void) => {
    const handler = () => cb()
    ipcRenderer.on(IPC.FOCUS_WINDOW, handler)
    return () => ipcRenderer.removeListener(IPC.FOCUS_WINDOW, handler)
  },

  onBadgeCountUpdated: (cb: (count: number) => void) => {
    const handler = (_: unknown, count: number) => cb(count)
    ipcRenderer.on(IPC.BADGE_COUNT_UPDATED, handler)
    return () => ipcRenderer.removeListener(IPC.BADGE_COUNT_UPDATED, handler)
  }
}

contextBridge.exposeInMainWorld('electronAPI', electronAPI)
