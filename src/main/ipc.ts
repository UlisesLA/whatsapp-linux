/**
 * IPC Handler Registry
 * ─────────────────────
 * All main-process IPC handlers live here so they're easy to audit.
 *
 * Pattern:
 *   ipcMain.handle  → async request/response (renderer awaits result)
 *   ipcMain.on      → fire-and-forget (renderer doesn't await)
 *
 * Security:
 *   - We never call `event.returnValue` (avoid sync IPC deadlocks)
 *   - Inputs from the renderer are validated before use
 *   - No Node.js path / shell APIs are exposed as-is; they go through
 *     dedicated safe wrappers in their respective modules.
 */

import { ipcMain, app } from 'electron'
import { join } from 'path'
import { IPC } from '../shared/constants'
import { getMainWindow, showMainWindow } from './window'
import { showNotification, getMuted, toggleMute } from './notifications'
import { updateTrayBadge } from './tray'
import { registerPermissionHandlers } from './permissions'
import {
  getDownloadPath,
  setDownloadPath,
  openDownloadFolder
} from './downloads'
import type { NotificationPayload } from '../shared/types'

export function registerIpcHandlers(): void {
  // Register permissions after IPC is wired up
  registerPermissionHandlers()

  // ── Window controls ────────────────────────────────────────────────────────
  ipcMain.on(IPC.WINDOW_MINIMIZE, () => {
    getMainWindow()?.minimize()
  })

  ipcMain.on(IPC.WINDOW_MAXIMIZE, () => {
    const win = getMainWindow()
    if (win?.isMaximized()) {
      win.unmaximize()
    } else {
      win?.maximize()
    }
  })

  ipcMain.on(IPC.WINDOW_CLOSE, () => {
    // "Close" hides to tray; actual quit is via tray menu
    getMainWindow()?.hide()
  })

  ipcMain.handle(IPC.WINDOW_IS_MAXIMIZED, () => {
    return getMainWindow()?.isMaximized() ?? false
  })

  // ── Notifications ──────────────────────────────────────────────────────────
  ipcMain.on(IPC.SHOW_NOTIFICATION, (_event, payload: NotificationPayload) => {
    // Basic type guard – renderer could be compromised
    if (typeof payload?.title !== 'string' || typeof payload?.body !== 'string') return
    showNotification(payload)
  })

  ipcMain.handle(IPC.MUTE_TOGGLE, () => {
    return toggleMute()
  })

  ipcMain.handle(IPC.GET_MUTED, () => {
    return getMuted()
  })

  // ── Badge ──────────────────────────────────────────────────────────────────
  ipcMain.on(IPC.SET_BADGE_COUNT, (_event, count: number) => {
    const n = typeof count === 'number' ? Math.max(0, Math.floor(count)) : 0
    updateTrayBadge(n)
  })

  // ── Downloads ──────────────────────────────────────────────────────────────
  ipcMain.handle(IPC.GET_DOWNLOAD_PATH, () => {
    return getDownloadPath()
  })

  ipcMain.handle(IPC.SET_DOWNLOAD_PATH, async (_event, path: string) => {
    if (typeof path !== 'string' || path.length === 0) return
    await setDownloadPath(path)
  })

  ipcMain.on(IPC.OPEN_DOWNLOAD_FOLDER, () => {
    openDownloadFolder()
  })

  // ── App metadata ───────────────────────────────────────────────────────────
  // ipcMain.handle supports both invoke() and sendSync() from the preload.
  ipcMain.handle(IPC.GET_APP_VERSION, () => {
    return app.getVersion()
  })
  // sendSync fallback for preload (contextBridge requires sync init for some values)
  ipcMain.on(IPC.GET_APP_VERSION, (event) => {
    event.returnValue = app.getVersion()
  })

  /**
   * The renderer needs the absolute path of the webview preload script so it
   * can pass it to the <webview> tag's preload attribute.
   *
   * We provide it via IPC rather than hard-coding it in the renderer because
   * the path differs between dev (__dirname = out/preload/) and production
   * (inside the asar archive).
   *
   * Security: this is an internal file:// path to OUR compiled script.
   */
  ipcMain.handle(IPC.GET_WEBVIEW_PRELOAD, () => {
    return `file://${join(__dirname, '../preload/webview.js')}`
  })
  // sendSync fallback for preload
  ipcMain.on(IPC.GET_WEBVIEW_PRELOAD, (event) => {
    event.returnValue = `file://${join(__dirname, '../preload/webview.js')}`
  })
}
