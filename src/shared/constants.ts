/**
 * Shared constants used across main, preload and renderer processes.
 *
 * WHY A SHARED MODULE?
 * Electron has three isolated JS environments (main, preload, renderer).
 * Keeping constants here prevents drift and guarantees both the security
 * layer and the UI use identical values.
 */

// ─── WhatsApp URLs ─────────────────────────────────────────────────────────────
export const WHATSAPP_URL = 'https://web.whatsapp.com'

/**
 * Domains that are allowed to load inside the webview.
 * All others are blocked – navigation outside this list opens the
 * system browser instead (or is simply denied).
 *
 * WhatsApp Web uses:
 *   web.whatsapp.com       – main PWA shell
 *   *.whatsapp.net         – media CDN (mmg, static, media, etc.)
 *   *.fbcdn.net            – Facebook CDN (avatars, stickers, GIFs)
 *   *.facebook.com         – login / account linking flow (rare)
 *   *.whatsapp.com         – API / upload endpoints
 */
export const ALLOWED_DOMAINS: readonly string[] = [
  'web.whatsapp.com',
  'whatsapp.com',
  'whatsapp.net',
  'fbcdn.net',
  'facebook.com',
  'wa.me'
]

// ─── Electron Partition ────────────────────────────────────────────────────────
/**
 * A *persistent* partition stores cookies, IndexedDB and localStorage between
 * sessions so the user stays logged in after a restart.
 *
 * The "persist:" prefix is what makes it persistent (vs in-memory).
 */
export const PARTITION = 'persist:whatsapp'

// ─── Window defaults ───────────────────────────────────────────────────────────
export const WINDOW_DEFAULTS = {
  width: 1280,
  height: 800,
  minWidth: 800,
  minHeight: 600
} as const

// ─── User-Agent ────────────────────────────────────────────────────────────────
/**
 * Mimic Chrome on Linux so WhatsApp Web presents the full desktop UI.
 * If WhatsApp starts blocking, update the version string to the latest
 * Chrome release.
 */
export const USER_AGENT =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'

// ─── IPC Channels ──────────────────────────────────────────────────────────────
/**
 * All IPC channel names in one place.
 * Never use magic strings – always import from here.
 */
export const IPC = {
  // renderer → main
  WINDOW_MINIMIZE: 'window:minimize',
  WINDOW_MAXIMIZE: 'window:maximize',
  WINDOW_CLOSE: 'window:close',
  WINDOW_IS_MAXIMIZED: 'window:is-maximized',
  SET_BADGE_COUNT: 'app:set-badge-count',
  SHOW_NOTIFICATION: 'notification:show',
  MUTE_TOGGLE: 'notification:mute-toggle',
  GET_MUTED: 'notification:get-muted',
  OPEN_DOWNLOAD_FOLDER: 'downloads:open-folder',
  SET_DOWNLOAD_PATH: 'downloads:set-path',
  GET_DOWNLOAD_PATH: 'downloads:get-path',
  GET_APP_VERSION: 'app:get-version',
  GET_WEBVIEW_PRELOAD: 'app:get-webview-preload',

  // main → renderer
  BADGE_COUNT_UPDATED: 'badge:updated',
  FOCUS_WINDOW: 'window:focus',
  DEEP_LINK: 'app:deep-link'
} as const

// ─── Store keys (electron-store / userData) ────────────────────────────────────
export const STORE_KEYS = {
  WINDOW_BOUNDS: 'windowBounds',
  DOWNLOAD_PATH: 'downloadPath',
  MUTED: 'muted',
  START_MINIMIZED: 'startMinimized'
} as const
