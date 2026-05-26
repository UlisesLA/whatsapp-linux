import { app, BrowserWindow } from 'electron'
import { createWindow, getMainWindow } from './window'
import { createTray, destroyTray } from './tray'
import { configureSession } from './session'
import { registerIpcHandlers } from './ipc'
import { applySecurity } from './security'

// ─── Catch ALL unhandled errors so they appear in the terminal ────────────────
process.on('uncaughtException', (err) => {
  console.error('[Main] uncaughtException:', err)
})
process.on('unhandledRejection', (reason) => {
  console.error('[Main] unhandledRejection:', reason)
})

// ─── Single instance ──────────────────────────────────────────────────────────
const gotLock = app.requestSingleInstanceLock()
if (!gotLock) { app.quit(); process.exit(0) }

app.on('second-instance', () => {
  const win = getMainWindow()
  if (win) { if (win.isMinimized()) win.restore(); win.focus() }
})

// ─── Linux / Wayland flags ────────────────────────────────────────────────────
if (process.platform === 'linux') {
  app.commandLine.appendSwitch('no-sandbox')
  app.commandLine.appendSwitch('disable-setuid-sandbox')
  if (process.env.WAYLAND_DISPLAY) {
    app.commandLine.appendSwitch('ozone-platform-hint', 'auto')
    app.commandLine.appendSwitch('enable-features', 'WaylandWindowDecorations')
  }
}

// ─── App ready ────────────────────────────────────────────────────────────────
app.whenReady().then(async () => {
  console.log('[Main] App ready, electron version:', process.versions.electron)

  try { configureSession() } catch(e) { console.error('[Main] configureSession error:', e) }
  try { applySecurity() }    catch(e) { console.error('[Main] applySecurity error:', e) }
  try { registerIpcHandlers() } catch(e) { console.error('[Main] registerIpcHandlers error:', e) }

  try {
    await createWindow()
    console.log('[Main] Window created')
  } catch(e) {
    console.error('[Main] createWindow error:', e)
  }

  try { createTray() } catch(e) { console.warn('[Main] Tray error (non-fatal):', e) }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) void createWindow()
  })
}).catch((e) => {
  console.error('[Main] whenReady error:', e)
})

// Keep alive even when all windows are closed (hide to tray)
app.on('window-all-closed', () => { /* intentional: keep running in tray */ })

app.on('before-quit', () => { destroyTray() })
