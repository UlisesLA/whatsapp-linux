import { BrowserWindow, screen, app, shell, session } from 'electron'
import { join } from 'path'
import { readFileSync, writeFileSync, existsSync } from 'fs'
import { WINDOW_DEFAULTS } from '../shared/constants'
import type { WindowBounds } from '../shared/types'
import path from 'path'

let mainWindow: BrowserWindow | null = null
let isQuitting = false

const settingsPath = join(app.getPath('userData'), 'window-state.json')

function loadWindowBounds(): WindowBounds {

  try {

    if (existsSync(settingsPath)) {

      return JSON.parse(
        readFileSync(settingsPath, 'utf8')
      ) as WindowBounds
    }

  } catch {

    console.warn('[Window] Failed loading window state')
  }

  return {
    ...WINDOW_DEFAULTS,
    x: 0,
    y: 0,
    maximized: true
  }
}

function saveWindowBounds(win: BrowserWindow): void {

  try {

    const bounds = win.getBounds()

    writeFileSync(
      settingsPath,
      JSON.stringify({
        ...bounds,
        maximized: win.isMaximized()
      }, null, 2)
    )

  } catch {

    console.warn('[Window] Failed saving window state')
  }
}

function boundsVisible(bounds: WindowBounds): boolean {

  return screen.getAllDisplays().some((display) => {

    const area = display.bounds

    return (
      bounds.x >= area.x &&
      bounds.y >= area.y &&
      bounds.x + bounds.width <= area.x + area.width &&
      bounds.y + bounds.height <= area.y + area.height
    )
  })
}

export async function createWindow(): Promise<BrowserWindow> {

 // console.log('[Window] Creating BrowserWindow')

  const saved = loadWindowBounds()

  const useSaved = boundsVisible(saved)

  const iconPath = join(__dirname, '../../resources/icon.png')

  mainWindow = new BrowserWindow({

    width: useSaved ? saved.width : WINDOW_DEFAULTS.width,
    height: useSaved ? saved.height : WINDOW_DEFAULTS.height,

    x: useSaved && !saved.maximized ? saved.x : undefined,
    y: useSaved && !saved.maximized ? saved.y : undefined,

    minWidth: WINDOW_DEFAULTS.minWidth,
    minHeight: WINDOW_DEFAULTS.minHeight,

    backgroundColor: '#111b21',

    title: 'WhatsApp',

    show: false,

    autoHideMenuBar: true,

    ...(existsSync(iconPath)
      ? { icon: iconPath }
      : {}),

  webPreferences: {

  partition: 'persist:whatsapp',

  nodeIntegration: false,

  contextIsolation: true,

  sandbox: false,

  webSecurity: true,

  allowRunningInsecureContent: false,

  devTools: false,

  spellcheck: false,

  backgroundThrottling: false,

  webgl: true,

  icon: path.join(__dirname, '../../resources/icon.png'),

  acceleratedCanvas: true

  }
  })

  //console.log('[Window] BrowserWindow created')

  // USER AGENT IMPORTANTE
  mainWindow.webContents.setUserAgent(
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
  )

  // DEBUG EVENTS
  mainWindow.webContents.on(
    'did-finish-load',
    () => {
      //console.log('[Window] did-finish-load')
    }
  )

  mainWindow.webContents.on(
    'did-fail-load',
    (_event, code, desc) => {
      console.error('[Window] did-fail-load:', code, desc)
    }
  )

  mainWindow.webContents.on(
    'render-process-gone',
    (_event, details) => {
      console.error('[Window] render-process-gone:', details)
    }
  )

  mainWindow.webContents.on(
    'unresponsive',
    () => {
      console.error('[Window] Renderer unresponsive')
    }
  )

  // BLOQUEAR POPUPS
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {

    //console.log('[Window] External URL blocked:', url)

    void shell.openExternal(url)

    return {
      action: 'deny'
    }
  })

  // PERMISOS
  session.defaultSession.setPermissionRequestHandler(
    (_webContents, permission, callback) => {

      console.log('[Permissions]', permission)

      const allowedPermissions = [
        'media',
        'notifications',
        'fullscreen',
        'clipboard-read',
        'clipboard-sanitized-write'
      ]

      callback(
        allowedPermissions.includes(permission)
      )
    }
  )

  // RECORDAR POSICIÓN
  const persistWindow = () => {

    if (mainWindow) {
      saveWindowBounds(mainWindow)
    }
  }

  mainWindow.on('resize', persistWindow)

  mainWindow.on('move', persistWindow)

  // MINIMIZE TO TRAY
 mainWindow.on('close', async (event) => {

  if (isQuitting) {

    return
  }

  event.preventDefault()

  isQuitting = true

  console.log('Closing app gracefully...')

  setTimeout(() => {

    mainWindow?.destroy()

  }, 1500)
})

  // MAXIMIZED
  if (saved.maximized) {
    mainWindow.maximize()
  }

  // SHOW WINDOW
  mainWindow.once('ready-to-show', () => {

    //console.log('[Window] ready-to-show')

    mainWindow?.show()

    mainWindow?.focus()

    
  })

  // LOAD WHATSAPP
  //console.log('[Window] Loading WhatsApp Web')

  try {

    await mainWindow.loadURL(
      'https://web.whatsapp.com'
    )

    //console.log('[Window] WhatsApp loaded successfully')

  } catch (error) {

    console.error('[Window] Failed loading WhatsApp:', error)
  }

  return mainWindow
}

export function getMainWindow(): BrowserWindow | null {

  return mainWindow
}

export function showMainWindow(): void {

  if (!mainWindow) {
    return
  }

  if (mainWindow.isMinimized()) {
    mainWindow.restore()
  }

  mainWindow.show()

  mainWindow.focus()
}