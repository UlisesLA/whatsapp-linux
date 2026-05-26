console.log('MAIN FILE STARTED')

import { app } from 'electron'
import { createWindow } from './window'

// DEBUG
process.on('uncaughtException', (err) => {
  console.error('uncaughtException:', err)
})

process.on('unhandledRejection', (err) => {
  console.error('unhandledRejection:', err)
})

// ELECTRON READY
app.whenReady().then(async () => {

  console.log('Electron READY')

  try {

    await createWindow()

    console.log('Window created')

  } catch (err) {

    console.error('createWindow FAILED:', err)
  }
})

// MACOS
app.on('activate', async () => {

  console.log('activate')

  try {

    await createWindow()

  } catch (err) {

    console.error(err)
  }
})

// QUIT
app.on('window-all-closed', () => {

  console.log('window-all-closed')

  if (process.platform !== 'darwin') {

    app.quit()
  }
})
