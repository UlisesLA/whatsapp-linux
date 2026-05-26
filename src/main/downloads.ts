/**
 * Download Manager
 * ────────────────
 * Handles all file downloads triggered by WhatsApp Web (images, videos,
 * documents, voice messages).
 *
 * Behaviour:
 *   - First run: shows a save dialog so the user picks a default folder
 *   - Subsequent runs: saves to the configured folder automatically
 *   - The user can change the folder via the tray menu → Settings
 *   - File names are sanitized to prevent path-traversal attacks
 *
 * Security note:
 *   We never auto-execute downloaded files. They land in the user's
 *   chosen directory and that's it.
 */

import { DownloadItem, WebContents, dialog, app, shell } from 'electron'
import { join, basename } from 'path'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { STORE_KEYS } from '../shared/constants'

// ─── Settings persistence ──────────────────────────────────────────────────────
const settingsFile = join(app.getPath('userData'), 'download-settings.json')

interface DownloadSettings {
  downloadPath: string
}

function loadSettings(): DownloadSettings {
  try {
    if (existsSync(settingsFile)) {
      return JSON.parse(readFileSync(settingsFile, 'utf8')) as DownloadSettings
    }
  } catch { /* ignore */ }
  return { downloadPath: app.getPath('downloads') }
}

function saveSettings(settings: DownloadSettings): void {
  try {
    writeFileSync(settingsFile, JSON.stringify(settings, null, 2))
  } catch { /* non-fatal */ }
}

let settings = loadSettings()

// ─── Path sanitization ────────────────────────────────────────────────────────
/**
 * Strip path separators and other dangerous characters from a filename.
 * WhatsApp sends descriptive filenames but we never trust external input.
 */
function sanitizeFilename(raw: string): string {
  return basename(raw)
    .replace(/[^a-zA-Z0-9._\-() ]/g, '_')
    .slice(0, 255)
}

// ─── Handler ──────────────────────────────────────────────────────────────────
export function handleDownload(
  event: Event,
  item: DownloadItem,
  _webContents: WebContents
): void {
  const filename = sanitizeFilename(item.getFilename())
  const targetDir = settings.downloadPath

  // Ensure the directory exists
  if (!existsSync(targetDir)) {
    mkdirSync(targetDir, { recursive: true })
  }

  const targetPath = join(targetDir, filename)
  item.setSavePath(targetPath)

  item.on('updated', (_, state) => {
    if (state === 'interrupted') {
      console.warn(`[Downloads] Interrupted: ${filename}`)
    }
  })

  item.once('done', (_, state) => {
    if (state === 'completed') {
      console.log(`[Downloads] Saved: ${targetPath}`)
      // Optionally reveal in file manager:
      // shell.showItemInFolder(targetPath)
    } else {
      console.error(`[Downloads] Failed (${state}): ${filename}`)
    }
  })
}

// ─── IPC-callable helpers ─────────────────────────────────────────────────────
export function getDownloadPath(): string {
  return settings.downloadPath
}

export async function setDownloadPath(newPath: string): Promise<void> {
  settings.downloadPath = newPath
  saveSettings(settings)
}

export async function chooseDownloadFolder(): Promise<string | null> {
  const result = await dialog.showOpenDialog({
    title: 'Choose download folder',
    defaultPath: settings.downloadPath,
    properties: ['openDirectory', 'createDirectory']
  })
  if (!result.canceled && result.filePaths[0]) {
    await setDownloadPath(result.filePaths[0])
    return result.filePaths[0]
  }
  return null
}

export function openDownloadFolder(): void {
  shell.openPath(settings.downloadPath).catch(console.error)
}
