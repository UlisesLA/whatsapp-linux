/**
 * Global type augmentation for the renderer.
 * Declares window.electronAPI (injected by preload/index.ts) and the
 * JSX <webview> element type (a built-in Electron DOM element, unknown to React).
 */

import type { ElectronAPI } from '../../../../shared/types'

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}

// ─── JSX <webview> element ─────────────────────────────────────────────────────
// Electron provides a custom <webview> HTML element that React doesn't know about.
// We add just the props we actually use.
declare namespace JSX {
  interface IntrinsicElements {
    webview: React.DetailedHTMLProps<WebViewHTMLAttributes, HTMLElement>
  }
}

interface WebViewHTMLAttributes extends React.HTMLAttributes<HTMLElement> {
  src?: string
  partition?: string
  preload?: string
  useragent?: string
  allowpopups?: string  // string 'true'/'false' or omit
  webpreferences?: string
  nodeintegration?: string
  disablewebsecurity?: string
  httpreferrer?: string
}
