/**
 * Notification Manager
 * ─────────────────────
 * Shows native Linux desktop notifications using Electron's Notification API,
 * which maps to:
 *   - libnotify / D-Bus notifications on GNOME, KDE, XFCE, Cinnamon
 *   - Hyprland uses the same D-Bus interface via a notification daemon
 *
 * Features:
 *   - Deduplication: the same notification tag won't fire twice in quick
 *     succession (WhatsApp may send multiple events for one message)
 *   - Mute state: user can silence notifications via tray menu
 *   - Focus guard: if the window is focused, suppress desktop notifications
 *     (WhatsApp's in-app badge still works)
 *   - Click-to-focus: clicking a notification brings the window to front
 *
 * NOTE: Sound is played by the renderer (Web Audio API) to avoid the
 * complexity of bundling and playing audio in the main process. The renderer
 * receives a 'play-sound' IPC message.
 */

import { Notification, app } from 'electron'
import { getMainWindow, showMainWindow } from './window'
import type { NotificationPayload } from '../shared/types'
import { join } from 'path'

// ─── State ────────────────────────────────────────────────────────────────────
let isMuted = false

/** Tag → timestamp of last shown notification (deduplication) */
const recentNotifications = new Map<string, number>()
const DEDUP_WINDOW_MS = 3000 // ignore identical tags within 3 seconds

// ─── Mute controls ────────────────────────────────────────────────────────────
export function getMuted(): boolean {
  return isMuted
}

export function setMuted(value: boolean): void {
  isMuted = value
}

export function toggleMute(): boolean {
  isMuted = !isMuted
  return isMuted
}

// ─── Show notification ────────────────────────────────────────────────────────
export function showNotification(payload: NotificationPayload): void {
  if (isMuted) return

  // Suppress if the main window is focused (user can see messages directly)
  const win = getMainWindow()
  if (win?.isFocused()) return

  // Deduplication
  const tag = payload.tag ?? `${payload.title}:${payload.body}`
  const lastShown = recentNotifications.get(tag) ?? 0
  const now = Date.now()
  if (now - lastShown < DEDUP_WINDOW_MS) return
  recentNotifications.set(tag, now)

  // Clean up old entries to prevent memory leak
  if (recentNotifications.size > 200) {
    const cutoff = now - 60_000
    for (const [k, v] of recentNotifications) {
      if (v < cutoff) recentNotifications.delete(k)
    }
  }

  // Build the notification
  const notif = new Notification({
    title: payload.title,
    body: payload.body,
    icon: join(__dirname, '../../resources/icon.png'),
    // urgency: 'normal' for messages, 'critical' for calls
    urgency: payload.type === 'call' || payload.type === 'video-call' ? 'critical' : 'normal',
    timeoutType: payload.type === 'call' ? 'never' : 'default',
    silent: true // We play our own sound in the renderer
  })

  notif.on('click', () => {
    showMainWindow()
    // Tell the renderer to focus the conversation (best-effort)
    win?.webContents.send('notification:clicked', payload)
  })

  notif.show()

  // Signal renderer to play the appropriate sound
  win?.webContents.send('notification:play-sound', payload.type)
}
