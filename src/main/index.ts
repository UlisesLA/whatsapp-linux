import { app } from 'electron'
import { createWindow } from './window'

import path from 'path'
import os from 'os'

// 👇 AQUÍ
app.disableHardwareAcceleration()

app.commandLine.appendSwitch(
  'disable-features',
  'WaylandFractionalScaleV1'
)

app.commandLine.appendSwitch(
  'enable-features',
  'WebRTCPipeWireCapturer'
)

app.commandLine.appendSwitch(
  'ozone-platform-hint',
  'auto'
)

app.commandLine.appendSwitch(
  'disable-gpu-sandbox'
)

app.setName('whatsapp-linux')

app.setPath(
  'userData',
  path.join(
    os.homedir(),
    '.config',
    'whatsapp-linux'
  )
)

// 👇 DESPUÉS YA
app.whenReady().then(async () => {

  await createWindow()
})