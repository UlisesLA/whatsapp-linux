import { session, app } from 'electron'
import { join } from 'path'
import { PARTITION, USER_AGENT } from '../shared/constants'
import { handleDownload } from './downloads'

export function configureSession(): void {
  const s = session.fromPartition(PARTITION)

  s.setUserAgent(USER_AGENT)

  console.log('[Session] userData:', app.getPath('userData'))

  // Certificate verification — reject errors, accept valid certs
  s.setCertificateVerifyProc((request, callback) => {
    callback(request.errorCode !== 0 ? -2 : 0)
  })

  // Downloads
  s.on('will-download', (event, item, webContents) => {
    try { handleDownload(event, item, webContents) } catch(e) { console.error('[Downloads]', e) }
  })
}
