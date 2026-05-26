/**
 * WebView Preload Script
 * ──────────────────────
 * Injected into the WhatsApp Web <webview> context.
 * Runs BEFORE WhatsApp's own scripts in a sandboxed, context-isolated
 * environment.
 *
 * What it does:
 *   1. Intercepts the browser Notification API so we can show native
 *      Linux notifications instead of (or in addition to) web notifications.
 *   2. Watches document.title for unread count "(N) WhatsApp" format.
 *   3. Sends IPC messages to the renderer (parent frame) via
 *      ipcRenderer.sendToHost().
 *
 * Why intercept Notification here rather than in main?
 *   The web Notification API is called inside WhatsApp's JS sandbox.
 *   Main process can't intercept JS API calls. The webview preload CAN,
 *   because it runs in the same Chromium renderer process (different context).
 *
 * Security:
 *   - contextIsolation: true means our override is in a separate V8 context;
 *     WhatsApp's scripts cannot inspect or tamper with our ipcRenderer.
 *   - We only expose sendToHost (renderer ← webview), never the reverse.
 *   - We read but never modify WhatsApp's DOM or application state.
 */

import { ipcRenderer } from 'electron'
import type { NotificationType } from '../shared/types'

// ─── Notification interception ────────────────────────────────────────────────

/**
 * Detect notification type from the title/body text.
 * WhatsApp doesn't give us a type field, so we infer it.
 */
function detectNotificationType(title: string, body: string): NotificationType {
  const combined = `${title} ${body}`.toLowerCase()
  if (combined.includes('incoming video call') || combined.includes('videollamada')) {
    return 'video-call'
  }
  if (combined.includes('incoming voice call') || combined.includes('llamada de voz')) {
    return 'call'
  }
  if (combined.includes('mentioned you') || combined.includes('te mencionó')) {
    return 'mention'
  }
  return 'message'
}

// Store the original Notification constructor so we can still create
// web notifications if needed (WhatsApp may rely on them internally).
const OriginalNotification = window.Notification

class InterceptedNotification extends OriginalNotification {
  constructor(title: string, options?: NotificationOptions) {
    super(title, options)

    // Forward to main process via renderer
    const body = options?.body ?? ''
    const tag = options?.tag ?? undefined
    const type = detectNotificationType(title, body)

    ipcRenderer.sendToHost('webview:notification', {
      title,
      body,
      tag,
      type
    })
  }

  // Proxy static permission methods
  static get permission(): NotificationPermission {
    return 'granted' // We always grant; the prompt is handled by permissions.ts
  }

  static requestPermission(): Promise<NotificationPermission> {
    return Promise.resolve('granted' as NotificationPermission)
  }
}

// Replace window.Notification
Object.defineProperty(window, 'Notification', {
  value: InterceptedNotification,
  writable: false,
  configurable: false
})

// ─── Unread badge (title observer) ───────────────────────────────────────────

/**
 * WhatsApp Web sets document.title to "(N) WhatsApp" when there are N
 * unread messages. We watch for this and forward the count.
 */
function extractUnreadCount(title: string): number {
  const match = /^\((\d+)\)/.exec(title)
  return match ? parseInt(match[1], 10) : 0
}

let lastBadgeCount = 0

function onTitleChange(): void {
  const count = extractUnreadCount(document.title)
  if (count !== lastBadgeCount) {
    lastBadgeCount = count
    ipcRenderer.sendToHost('webview:badge', { count })
  }
}

// MutationObserver is more efficient than polling
const titleObserver = new MutationObserver(onTitleChange)
titleObserver.observe(document.querySelector('title') ?? document.documentElement, {
  subtree: true,
  characterData: true,
  childList: true
})

// Initial check when page loads
window.addEventListener('load', onTitleChange)

// ─── Connection status ────────────────────────────────────────────────────────
window.addEventListener('online', () => {
  ipcRenderer.sendToHost('webview:connection', { online: true })
})

window.addEventListener('offline', () => {
  ipcRenderer.sendToHost('webview:connection', { online: false })
})
