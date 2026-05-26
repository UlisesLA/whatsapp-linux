/**
 * Types shared across main, preload and renderer processes.
 * Keep this file free of Node.js or browser-specific imports.
 */

// ─── Notification payload ──────────────────────────────────────────────────────
export interface NotificationPayload {
  title: string
  body: string
  /** Optional URL to an image (avatar, etc.) */
  imageUrl?: string
  /** 'message' | 'call' | 'video-call' | 'mention' */
  type: NotificationType
  /** Tag used to deduplicate / replace notifications */
  tag?: string
}

export type NotificationType = 'message' | 'call' | 'video-call' | 'mention'

// ─── Window state ──────────────────────────────────────────────────────────────
export interface WindowBounds {
  x: number
  y: number
  width: number
  height: number
  maximized: boolean
}

// ─── IPC exposed to renderer via contextBridge ────────────────────────────────
export interface ElectronAPI {
  /** Full file:// path to the webview preload script */
  webviewPreloadPath: string

  /** App version from package.json */
  version: string

  // Window
  minimizeWindow: () => void
  maximizeWindow: () => void
  closeWindow: () => void
  isMaximized: () => Promise<boolean>

  // Notifications
  showNativeNotification: (payload: NotificationPayload) => void
  toggleMute: () => Promise<boolean>
  isMuted: () => Promise<boolean>

  // Downloads
  openDownloadFolder: () => void
  setDownloadPath: (path: string) => Promise<void>
  getDownloadPath: () => Promise<string>

  // Badges (unread count shown in taskbar / tray)
  setBadgeCount: (count: number) => void

  // Listeners from main → renderer
  onFocusWindow: (cb: () => void) => VoidFunction
  onBadgeCountUpdated: (cb: (count: number) => void) => VoidFunction
}

// ─── Webview preload → renderer IPC messages ──────────────────────────────────
export interface WebviewIpcMessage {
  channel: 'notification' | 'badge' | 'call'
  data: unknown
}

export interface WebviewNotificationData {
  title: string
  body: string
  tag?: string
  type: NotificationType
}

export interface WebviewBadgeData {
  count: number
}
