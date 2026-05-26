import { BrowserWindow, screen, app } from 'electron'
import { join } from 'path'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { WINDOW_DEFAULTS } from '../shared/constants'
import type { WindowBounds } from '../shared/types'

let mainWindow: BrowserWindow | null = null

const settingsPath = join(app.getPath('userData'), 'window-state.json')

function loadWindowBounds(): WindowBounds {
  try {
    if (existsSync(settingsPath)) {
      return JSON.parse(readFileSync(settingsPath, 'utf8')) as WindowBounds
    }
  } catch { /* use defaults */ }
  return { ...WINDOW_DEFAULTS, x: 0, y: 0, maximized: true }
}

function saveWindowBounds(win: BrowserWindow): void {
  try {
    const bounds = win.getBounds()
    writeFileSync(settingsPath, JSON.stringify({ ...bounds, maximized: win.isMaximized() }, null, 2))
  } catch { /* non-fatal */ }
}

function boundsVisible(b: WindowBounds): boolean {
  return screen.getAllDisplays().some((d) => {
    const { x, y, width, height } = d.bounds
    return b.x >= x && b.y >= y && b.x + b.width <= x + width && b.y + b.height <= y + height
  })
}

export async function createWindow(): Promise<BrowserWindow> {
  const saved = loadWindowBounds()
  const useSaved = boundsVisible(saved)

  // Find icon path
  const iconPath = join(__dirname, '../../resources/icon.png')

  mainWindow = new BrowserWindow({
    width: useSaved ? saved.width : WINDOW_DEFAULTS.width,
    height: useSaved ? saved.height : WINDOW_DEFAULTS.height,
    x: useSaved && !saved.maximized ? saved.x : undefined,
    y: useSaved && !saved.maximized ? saved.y : undefined,
    minWidth: WINDOW_DEFAULTS.minWidth,
    minHeight: WINDOW_DEFAULTS.minHeight,
    backgroundColor: '#111b21',
    ...(existsSync(iconPath) ? { icon: iconPath } : {}),
    title: 'WhatsApp',
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,          // false = preload can use require(); safer with system electron
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: true,
      partition: 'persist:renderer',
      devTools: true,          // keep open in dev to see errors
    }
  })

  if (saved.maximized) mainWindow.maximize()

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
    mainWindow?.focus()
    // Open DevTools so we can see renderer errors
    if (!app.isPackaged) mainWindow?.webContents.openDevTools({ mode: 'detach' })
  })

  const persist = () => { if (mainWindow) saveWindowBounds(mainWindow) }
  mainWindow.on('resize', persist)
  mainWindow.on('move', persist)
  mainWindow.on('close', (e) => {
    persist()
    const appObj = app as unknown as { isQuitting?: boolean }
    if (!appObj.isQuitting) { e.preventDefault(); mainWindow?.hide() }
  })

  // Load renderer
  if (!app.isPackaged && process.env['ELECTRON_RENDERER_URL']) {
    console.log('[Window] Loading dev URL:', process.env['ELECTRON_RENDERER_URL'])
    await mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    const htmlPath = join(__dirname, '../renderer/index.html')
    console.log('[Window] Loading file:', htmlPath)
    await mainWindow.loadFile(htmlPath)
  }

  return mainWindow
}

export function getMainWindow(): BrowserWindow | null { return mainWindow }

export function showMainWindow(): void {
  if (!mainWindow) return
  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.show()
  mainWindow.focus()
}
