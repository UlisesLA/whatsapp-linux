import { useRef, useState, useEffect, useCallback } from 'react'
import { LoadingScreen } from './components/LoadingScreen'
import { ConnectionIndicator, type ConnectionStatus } from './components/ConnectionIndicator'
import { WHATSAPP_URL } from '../../shared/constants'
import type { WebviewNotificationData, WebviewBadgeData } from '../../shared/types'
import './styles/global.css'

// ─── Notification sound via Web Audio ─────────────────────────────────────────
type SoundType = 'message' | 'call' | 'video-call' | 'mention'

function playSound(type: SoundType): void {
  try {
    const ctx = new AudioContext()
    const gain = ctx.createGain()
    gain.connect(ctx.destination)
    gain.gain.setValueAtTime(0.3, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4)
    const osc = ctx.createOscillator()
    osc.connect(gain)
    osc.type = 'sine'
    if (type === 'call' || type === 'video-call') {
      osc.frequency.setValueAtTime(880, ctx.currentTime)
    } else {
      osc.frequency.setValueAtTime(880, ctx.currentTime)
      osc.frequency.setValueAtTime(1100, ctx.currentTime + 0.1)
    }
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.4)
    osc.onended = () => ctx.close().catch(() => {})
  } catch { /* non-fatal */ }
}

// ─── Component ─────────────────────────────────────────────────────────────────
export function App() {
  const webviewRef = useRef<HTMLElement>(null)
  const [loading, setLoading] = useState(true)
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('online')
  const [loadError, setLoadError] = useState<string | null>(null)

  // Get preload path — available synchronously from contextBridge
  const webviewPreload = window.electronAPI?.webviewPreloadPath ?? ''

  // ── Webview events ──────────────────────────────────────────────────────────
  useEffect(() => {
    const webview = webviewRef.current
    if (!webview) return

    const onStartLoad = () => { setLoading(true); setLoadError(null) }

    const onDomReady = () => {
      setTimeout(() => setLoading(false), 800)
    }

    const onFailLoad = (e: Event & { errorCode?: number; errorDescription?: string }) => {
      if (e.errorCode !== -3) {
        setLoadError(`Error al cargar WhatsApp (${e.errorCode ?? 'desconocido'})`)
        setLoading(false)
      }
    }

    const onIpcMessage = (e: Event & { channel?: string; args?: unknown[] }) => {
      const channel = e.channel ?? ''
      const args = e.args ?? []

      if (channel === 'webview:notification') {
        const data = args[0] as WebviewNotificationData
        window.electronAPI?.showNativeNotification({
          title: data.title,
          body: data.body,
          tag: data.tag,
          type: data.type
        })
        playSound(data.type as SoundType)
      } else if (channel === 'webview:badge') {
        const { count } = args[0] as WebviewBadgeData
        window.electronAPI?.setBadgeCount(count)
      } else if (channel === 'webview:connection') {
        const { online } = args[0] as { online: boolean }
        setConnectionStatus(online ? 'online' : 'offline')
      }
    }

    const onNewWindow = (e: Event) => e.preventDefault()

    webview.addEventListener('did-start-loading', onStartLoad)
    webview.addEventListener('dom-ready', onDomReady)
    webview.addEventListener('did-fail-load', onFailLoad as EventListener)
    webview.addEventListener('ipc-message', onIpcMessage as EventListener)
    webview.addEventListener('new-window', onNewWindow)

    return () => {
      webview.removeEventListener('did-start-loading', onStartLoad)
      webview.removeEventListener('dom-ready', onDomReady)
      webview.removeEventListener('did-fail-load', onFailLoad as EventListener)
      webview.removeEventListener('ipc-message', onIpcMessage as EventListener)
      webview.removeEventListener('new-window', onNewWindow)
    }
  }, [])

  // ── Network status ──────────────────────────────────────────────────────────
  useEffect(() => {
    const onOnline = () => setConnectionStatus('online')
    const onOffline = () => setConnectionStatus('offline')
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  const handleRetry = useCallback(() => {
    const wv = webviewRef.current as HTMLElement & { reload?: () => void }
    wv?.reload?.()
    setLoadError(null)
    setLoading(true)
  }, [])

  return (
    <div className="app-container">
      <ConnectionIndicator status={connectionStatus} />

      <div className="webview-wrapper">
        <webview
          ref={webviewRef}
          src={WHATSAPP_URL}
          partition="persist:whatsapp"
          {...(webviewPreload ? { preload: webviewPreload } : {})}
          useragent="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
          nodeintegration="false"
          webpreferences="contextIsolation=yes,nodeIntegration=no"
          style={{ width: '100%', height: '100%', position: 'absolute', inset: '0', border: 'none', display: 'block' }}
        />

        <LoadingScreen visible={loading} />

        {loadError && !loading && (
          <div style={{
            position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', gap: 16,
            background: 'var(--wa-bg)', color: 'var(--wa-text-dim)', fontSize: 14
          }}>
            <p>{loadError}</p>
            <button onClick={handleRetry} style={{
              padding: '8px 20px', background: 'var(--wa-green)', color: '#fff',
              border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 14
            }}>Reintentar</button>
          </div>
        )}
      </div>
    </div>
  )
}
