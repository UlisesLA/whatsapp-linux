/**
 * Security Module
 * ───────────────
 * Implements the Electron Security Checklist:
 * https://www.electronjs.org/docs/latest/tutorial/security
 *
 * Key protections:
 *   1.  Block all navigation outside allowed domains (prevents phishing/redirect attacks)
 *   2.  Deny new window creation from the renderer (prevents pop-under attacks)
 *   3.  Enforce webview security settings via will-attach-webview
 *   4.  Validate the webview preload path to prevent script injection
 *   5.  Block mixed content and insecure navigation
 */

import { app, shell, BrowserWindow } from 'electron'
import { join, normalize, resolve } from 'path'
import { ALLOWED_DOMAINS, WHATSAPP_URL } from '../shared/constants'

// ─── URL helpers ──────────────────────────────────────────────────────────────

/**
 * Returns true if the given URL is within one of our allowed domains.
 *
 * We check the *hostname suffix* (e.g. "mmg.whatsapp.net" passes for
 * "whatsapp.net") to handle all WhatsApp subdomains without maintaining
 * an exhaustive list.
 */
export function isAllowedUrl(urlStr: string): boolean {
  try {
    const url = new URL(urlStr)

    // Must be HTTPS
    if (url.protocol !== 'https:') return false

    return ALLOWED_DOMAINS.some(
      (domain) => url.hostname === domain || url.hostname.endsWith('.' + domain)
    )
  } catch {
    return false
  }
}

// ─── Main security policy ─────────────────────────────────────────────────────
export function applySecurity(): void {
  // ── 1. Block dangerous new windows from any renderer ──────────────────────
  // When the renderer calls window.open() or a link targets="_blank", Electron
  // fires setWindowOpenHandler. We only allow opening URLs in the system browser.
  app.on('web-contents-created', (_, contents) => {
    // Block popups / new-window entirely at the renderer level
    contents.setWindowOpenHandler(({ url }) => {
      // Open allowed WhatsApp links in the system browser (e.g. wa.me links)
      if (isAllowedUrl(url)) {
        void shell.openExternal(url)
      }
      // Never open a new Electron window
      return { action: 'deny' }
    })

    // ── 2. Block navigating the main frame outside WhatsApp ────────────────
    contents.on('will-navigate', (event, url) => {
      // The renderer itself only loads file:// (local React app) – never let
      // it navigate to an external URL.
      if (url.startsWith('file://')) return
      if (!isAllowedUrl(url)) {
        event.preventDefault()
        // If it looks like an intentional user click on an external link,
        // open it in the system browser.
        void shell.openExternal(url)
      }
    })

    // ── 3. Validate webview settings before attachment ─────────────────────
    // This is the critical security gate for the embedded <webview>.
    // Electron fires this on the *parent* webContents (the React renderer)
    // before the webview is attached to the DOM.
    contents.on('will-attach-webview', (event, webPreferences, params) => {
      // Validate that the webview is loading WhatsApp (only)
      if (params.src && !isAllowedUrl(params.src)) {
        console.error(`[Security] Blocked webview with disallowed src: ${params.src}`)
        event.preventDefault()
        return
      }

      // ── Enforce security flags ─────────────────────────────────────────
      // Reject whatever the renderer requested and enforce our own settings.
      // This prevents a compromised renderer from weakening the webview.

      // NEVER allow Node.js inside the webview (WhatsApp Web doesn't need it)
      webPreferences.nodeIntegration = false
      webPreferences.nodeIntegrationInSubFrames = false

      // ContextIsolation separates the preload from the page scripts
      webPreferences.contextIsolation = true

      // Validate and force our own preload – never accept arbitrary preloads
      // from the renderer HTML (could be path-traversal attack)
      const expectedPreload = normalize(
        resolve(join(__dirname, '../preload/webview.js'))
      )
      if (webPreferences.preload) {
        const requestedPreload = normalize(
          decodeURIComponent(
            webPreferences.preload.replace(/^file:\/\//, '')
          )
        )
        if (requestedPreload !== expectedPreload) {
          console.warn('[Security] Replaced webview preload with trusted path')
        }
      }
      webPreferences.preload = `file://${expectedPreload}`

      // Enforce web security (CORS, mixed-content)
      webPreferences.webSecurity = true
      webPreferences.allowRunningInsecureContent = false
    })
  })

  // ── 4. Prevent Electron from being used as a phishing frame ───────────────
  // If someone tricks the user into visiting a malicious site that tries to
  // iframe our window, deny it.
  BrowserWindow.getAllWindows().forEach((win) => {
    win.webContents.session.webRequest.onHeadersReceived((details, callback) => {
      callback({
        responseHeaders: {
          ...details.responseHeaders,
          'X-Frame-Options': ['DENY'],
          'X-Content-Type-Options': ['nosniff']
        }
      })
    })
  })
}
