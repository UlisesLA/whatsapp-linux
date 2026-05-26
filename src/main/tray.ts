import { Tray, Menu, app, nativeImage } from 'electron'
import { join } from 'path'
import { existsSync } from 'fs'
import { showMainWindow } from './window'
import { getMuted, toggleMute } from './notifications'

let tray: Tray | null = null
let badgeCount = 0

export function createTray(): void {
  try {
    const iconPath = join(__dirname, '../../resources/tray.png')
    const fallback = join(__dirname, '../../resources/icon.png')
    const usePath = existsSync(iconPath) ? iconPath : (existsSync(fallback) ? fallback : '')
    if (!usePath) { console.warn('[Tray] No icon found, skipping tray'); return }

    const icon = nativeImage.createFromPath(usePath).resize({ width: 22, height: 22 })
    tray = new Tray(icon)
    tray.setToolTip('WhatsApp')
    updateTrayMenu()
    tray.on('click', () => showMainWindow())
  } catch (e) {
    console.warn('[Tray] Failed to create tray:', e)
  }
}

function updateTrayMenu(): void {
  if (!tray) return
  const muted = getMuted()
  const menu = Menu.buildFromTemplate([
    { label: badgeCount > 0 ? `Abrir WhatsApp (${badgeCount})` : 'Abrir WhatsApp', click: () => showMainWindow() },
    { type: 'separator' },
    { label: muted ? 'Activar notificaciones' : 'Silenciar notificaciones', type: 'checkbox', checked: muted,
      click: () => { toggleMute(); updateTrayMenu() } },
    { type: 'separator' },
    { label: 'Salir', click: () => {
      ;(app as unknown as { isQuitting: boolean }).isQuitting = true
      app.quit()
    }}
  ])
  tray.setContextMenu(menu)
  tray.setToolTip(badgeCount > 0 ? `WhatsApp (${badgeCount})` : 'WhatsApp')
}

export function updateTrayBadge(count: number): void {
  badgeCount = count
  updateTrayMenu()
  try { app.setBadgeCount(count) } catch { /* some DEs don't support it */ }
}

export function destroyTray(): void {
  tray?.destroy()
  tray = null
}
