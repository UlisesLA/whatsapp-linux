import { session } from 'electron'
import { PARTITION, ALLOWED_DOMAINS } from '../shared/constants'

const ALLOWED_PERMISSIONS = new Set([
  'media', 'notifications', 'audioCapture', 'videoCapture',
  'geolocation', 'clipboard-read', 'fullscreen', 'display-capture', 'mediaKeySystem'
])

function isWhatsAppOrigin(origin: string): boolean {
  try {
    const hostname = new URL(origin).hostname
    return ALLOWED_DOMAINS.some((d) => hostname === d || hostname.endsWith('.' + d))
  } catch { return false }
}

export function registerPermissionHandlers(): void {
  const s = session.fromPartition(PARTITION)

  s.setPermissionRequestHandler((webContents, permission, callback, details) => {
    const origin = details.requestingUrl ?? ''
    const granted = isWhatsAppOrigin(origin) && ALLOWED_PERMISSIONS.has(permission)
    console.log(`[Permissions] ${granted ? 'GRANT' : 'DENY'} "${permission}" for ${origin}`)
    callback(granted)
  })

  s.setPermissionCheckHandler((webContents, permission, requestingOrigin) => {
    return isWhatsAppOrigin(requestingOrigin) && ALLOWED_PERMISSIONS.has(permission)
  })

  // setDisplayMediaRequestHandler API varies by Electron version — skip for now
  // WhatsApp Web handles screen sharing via its own flow
}
