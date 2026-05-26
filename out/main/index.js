"use strict";
const electron = require("electron");
const path = require("path");
const fs = require("fs");
const ALLOWED_DOMAINS = [
  "web.whatsapp.com",
  "whatsapp.com",
  "whatsapp.net",
  "fbcdn.net",
  "facebook.com",
  "wa.me"
];
const PARTITION = "persist:whatsapp";
const WINDOW_DEFAULTS = {
  width: 1280,
  height: 800,
  minWidth: 800,
  minHeight: 600
};
const USER_AGENT = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";
const IPC = {
  // renderer → main
  WINDOW_MINIMIZE: "window:minimize",
  WINDOW_MAXIMIZE: "window:maximize",
  WINDOW_CLOSE: "window:close",
  WINDOW_IS_MAXIMIZED: "window:is-maximized",
  SET_BADGE_COUNT: "app:set-badge-count",
  SHOW_NOTIFICATION: "notification:show",
  MUTE_TOGGLE: "notification:mute-toggle",
  GET_MUTED: "notification:get-muted",
  OPEN_DOWNLOAD_FOLDER: "downloads:open-folder",
  SET_DOWNLOAD_PATH: "downloads:set-path",
  GET_DOWNLOAD_PATH: "downloads:get-path",
  GET_APP_VERSION: "app:get-version",
  GET_WEBVIEW_PRELOAD: "app:get-webview-preload"
};
let mainWindow = null;
const settingsPath = path.join(electron.app.getPath("userData"), "window-state.json");
function loadWindowBounds() {
  try {
    if (fs.existsSync(settingsPath)) {
      return JSON.parse(fs.readFileSync(settingsPath, "utf8"));
    }
  } catch {
  }
  return { ...WINDOW_DEFAULTS, x: 0, y: 0, maximized: true };
}
function saveWindowBounds(win) {
  try {
    const bounds = win.getBounds();
    fs.writeFileSync(settingsPath, JSON.stringify({ ...bounds, maximized: win.isMaximized() }, null, 2));
  } catch {
  }
}
function boundsVisible(b) {
  return electron.screen.getAllDisplays().some((d) => {
    const { x, y, width, height } = d.bounds;
    return b.x >= x && b.y >= y && b.x + b.width <= x + width && b.y + b.height <= y + height;
  });
}
async function createWindow() {
  const saved = loadWindowBounds();
  const useSaved = boundsVisible(saved);
  const iconPath = path.join(__dirname, "../../resources/icon.png");
  mainWindow = new electron.BrowserWindow({
    width: useSaved ? saved.width : WINDOW_DEFAULTS.width,
    height: useSaved ? saved.height : WINDOW_DEFAULTS.height,
    x: useSaved && !saved.maximized ? saved.x : void 0,
    y: useSaved && !saved.maximized ? saved.y : void 0,
    minWidth: WINDOW_DEFAULTS.minWidth,
    minHeight: WINDOW_DEFAULTS.minHeight,
    backgroundColor: "#111b21",
    ...fs.existsSync(iconPath) ? { icon: iconPath } : {},
    title: "WhatsApp",
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "../preload/index.js"),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
      // false = preload can use require(); safer with system electron
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: true,
      partition: "persist:renderer",
      devTools: true
      // keep open in dev to see errors
    }
  });
  if (saved.maximized) mainWindow.maximize();
  mainWindow.once("ready-to-show", () => {
    mainWindow?.show();
    mainWindow?.focus();
    if (!electron.app.isPackaged) mainWindow?.webContents.openDevTools({ mode: "detach" });
  });
  const persist = () => {
    if (mainWindow) saveWindowBounds(mainWindow);
  };
  mainWindow.on("resize", persist);
  mainWindow.on("move", persist);
  mainWindow.on("close", (e) => {
    persist();
    const appObj = electron.app;
    if (!appObj.isQuitting) {
      e.preventDefault();
      mainWindow?.hide();
    }
  });
  if (!electron.app.isPackaged && process.env["ELECTRON_RENDERER_URL"]) {
    console.log("[Window] Loading dev URL:", process.env["ELECTRON_RENDERER_URL"]);
    await mainWindow.loadURL(process.env["ELECTRON_RENDERER_URL"]);
  } else {
    const htmlPath = path.join(__dirname, "../renderer/index.html");
    console.log("[Window] Loading file:", htmlPath);
    await mainWindow.loadFile(htmlPath);
  }
  return mainWindow;
}
function getMainWindow() {
  return mainWindow;
}
function showMainWindow() {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}
let isMuted = false;
const recentNotifications = /* @__PURE__ */ new Map();
const DEDUP_WINDOW_MS = 3e3;
function getMuted() {
  return isMuted;
}
function toggleMute() {
  isMuted = !isMuted;
  return isMuted;
}
function showNotification(payload) {
  if (isMuted) return;
  const win = getMainWindow();
  if (win?.isFocused()) return;
  const tag = payload.tag ?? `${payload.title}:${payload.body}`;
  const lastShown = recentNotifications.get(tag) ?? 0;
  const now = Date.now();
  if (now - lastShown < DEDUP_WINDOW_MS) return;
  recentNotifications.set(tag, now);
  if (recentNotifications.size > 200) {
    const cutoff = now - 6e4;
    for (const [k, v] of recentNotifications) {
      if (v < cutoff) recentNotifications.delete(k);
    }
  }
  const notif = new electron.Notification({
    title: payload.title,
    body: payload.body,
    icon: path.join(__dirname, "../../resources/icon.png"),
    // urgency: 'normal' for messages, 'critical' for calls
    urgency: payload.type === "call" || payload.type === "video-call" ? "critical" : "normal",
    timeoutType: payload.type === "call" ? "never" : "default",
    silent: true
    // We play our own sound in the renderer
  });
  notif.on("click", () => {
    showMainWindow();
    win?.webContents.send("notification:clicked", payload);
  });
  notif.show();
  win?.webContents.send("notification:play-sound", payload.type);
}
let tray = null;
let badgeCount = 0;
function createTray() {
  try {
    const iconPath = path.join(__dirname, "../../resources/tray.png");
    const fallback = path.join(__dirname, "../../resources/icon.png");
    const usePath = fs.existsSync(iconPath) ? iconPath : fs.existsSync(fallback) ? fallback : "";
    if (!usePath) {
      console.warn("[Tray] No icon found, skipping tray");
      return;
    }
    const icon = electron.nativeImage.createFromPath(usePath).resize({ width: 22, height: 22 });
    tray = new electron.Tray(icon);
    tray.setToolTip("WhatsApp");
    updateTrayMenu();
    tray.on("click", () => showMainWindow());
  } catch (e) {
    console.warn("[Tray] Failed to create tray:", e);
  }
}
function updateTrayMenu() {
  if (!tray) return;
  const muted = getMuted();
  const menu = electron.Menu.buildFromTemplate([
    { label: badgeCount > 0 ? `Abrir WhatsApp (${badgeCount})` : "Abrir WhatsApp", click: () => showMainWindow() },
    { type: "separator" },
    {
      label: muted ? "Activar notificaciones" : "Silenciar notificaciones",
      type: "checkbox",
      checked: muted,
      click: () => {
        toggleMute();
        updateTrayMenu();
      }
    },
    { type: "separator" },
    { label: "Salir", click: () => {
      electron.app.isQuitting = true;
      electron.app.quit();
    } }
  ]);
  tray.setContextMenu(menu);
  tray.setToolTip(badgeCount > 0 ? `WhatsApp (${badgeCount})` : "WhatsApp");
}
function updateTrayBadge(count) {
  badgeCount = count;
  updateTrayMenu();
  try {
    electron.app.setBadgeCount(count);
  } catch {
  }
}
function destroyTray() {
  tray?.destroy();
  tray = null;
}
const settingsFile = path.join(electron.app.getPath("userData"), "download-settings.json");
function loadSettings() {
  try {
    if (fs.existsSync(settingsFile)) {
      return JSON.parse(fs.readFileSync(settingsFile, "utf8"));
    }
  } catch {
  }
  return { downloadPath: electron.app.getPath("downloads") };
}
function saveSettings(settings2) {
  try {
    fs.writeFileSync(settingsFile, JSON.stringify(settings2, null, 2));
  } catch {
  }
}
let settings = loadSettings();
function sanitizeFilename(raw) {
  return path.basename(raw).replace(/[^a-zA-Z0-9._\-() ]/g, "_").slice(0, 255);
}
function handleDownload(event, item, _webContents) {
  const filename = sanitizeFilename(item.getFilename());
  const targetDir = settings.downloadPath;
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  const targetPath = path.join(targetDir, filename);
  item.setSavePath(targetPath);
  item.on("updated", (_, state) => {
    if (state === "interrupted") {
      console.warn(`[Downloads] Interrupted: ${filename}`);
    }
  });
  item.once("done", (_, state) => {
    if (state === "completed") {
      console.log(`[Downloads] Saved: ${targetPath}`);
    } else {
      console.error(`[Downloads] Failed (${state}): ${filename}`);
    }
  });
}
function getDownloadPath() {
  return settings.downloadPath;
}
async function setDownloadPath(newPath) {
  settings.downloadPath = newPath;
  saveSettings(settings);
}
function openDownloadFolder() {
  electron.shell.openPath(settings.downloadPath).catch(console.error);
}
function configureSession() {
  const s = electron.session.fromPartition(PARTITION);
  s.setUserAgent(USER_AGENT);
  console.log("[Session] userData:", electron.app.getPath("userData"));
  s.setCertificateVerifyProc((request, callback) => {
    callback(request.errorCode !== 0 ? -2 : 0);
  });
  s.on("will-download", (event, item, webContents) => {
    try {
      handleDownload(event, item, webContents);
    } catch (e) {
      console.error("[Downloads]", e);
    }
  });
}
const ALLOWED_PERMISSIONS = /* @__PURE__ */ new Set([
  "media",
  "notifications",
  "audioCapture",
  "videoCapture",
  "geolocation",
  "clipboard-read",
  "fullscreen",
  "display-capture",
  "mediaKeySystem"
]);
function isWhatsAppOrigin(origin) {
  try {
    const hostname = new URL(origin).hostname;
    return ALLOWED_DOMAINS.some((d) => hostname === d || hostname.endsWith("." + d));
  } catch {
    return false;
  }
}
function registerPermissionHandlers() {
  const s = electron.session.fromPartition(PARTITION);
  s.setPermissionRequestHandler((webContents, permission, callback, details) => {
    const origin = details.requestingUrl ?? "";
    const granted = isWhatsAppOrigin(origin) && ALLOWED_PERMISSIONS.has(permission);
    console.log(`[Permissions] ${granted ? "GRANT" : "DENY"} "${permission}" for ${origin}`);
    callback(granted);
  });
  s.setPermissionCheckHandler((webContents, permission, requestingOrigin) => {
    return isWhatsAppOrigin(requestingOrigin) && ALLOWED_PERMISSIONS.has(permission);
  });
}
function registerIpcHandlers() {
  registerPermissionHandlers();
  electron.ipcMain.on(IPC.WINDOW_MINIMIZE, () => {
    getMainWindow()?.minimize();
  });
  electron.ipcMain.on(IPC.WINDOW_MAXIMIZE, () => {
    const win = getMainWindow();
    if (win?.isMaximized()) {
      win.unmaximize();
    } else {
      win?.maximize();
    }
  });
  electron.ipcMain.on(IPC.WINDOW_CLOSE, () => {
    getMainWindow()?.hide();
  });
  electron.ipcMain.handle(IPC.WINDOW_IS_MAXIMIZED, () => {
    return getMainWindow()?.isMaximized() ?? false;
  });
  electron.ipcMain.on(IPC.SHOW_NOTIFICATION, (_event, payload) => {
    if (typeof payload?.title !== "string" || typeof payload?.body !== "string") return;
    showNotification(payload);
  });
  electron.ipcMain.handle(IPC.MUTE_TOGGLE, () => {
    return toggleMute();
  });
  electron.ipcMain.handle(IPC.GET_MUTED, () => {
    return getMuted();
  });
  electron.ipcMain.on(IPC.SET_BADGE_COUNT, (_event, count) => {
    const n = typeof count === "number" ? Math.max(0, Math.floor(count)) : 0;
    updateTrayBadge(n);
  });
  electron.ipcMain.handle(IPC.GET_DOWNLOAD_PATH, () => {
    return getDownloadPath();
  });
  electron.ipcMain.handle(IPC.SET_DOWNLOAD_PATH, async (_event, path2) => {
    if (typeof path2 !== "string" || path2.length === 0) return;
    await setDownloadPath(path2);
  });
  electron.ipcMain.on(IPC.OPEN_DOWNLOAD_FOLDER, () => {
    openDownloadFolder();
  });
  electron.ipcMain.handle(IPC.GET_APP_VERSION, () => {
    return electron.app.getVersion();
  });
  electron.ipcMain.on(IPC.GET_APP_VERSION, (event) => {
    event.returnValue = electron.app.getVersion();
  });
  electron.ipcMain.handle(IPC.GET_WEBVIEW_PRELOAD, () => {
    return `file://${path.join(__dirname, "../preload/webview.js")}`;
  });
  electron.ipcMain.on(IPC.GET_WEBVIEW_PRELOAD, (event) => {
    event.returnValue = `file://${path.join(__dirname, "../preload/webview.js")}`;
  });
}
function isAllowedUrl(urlStr) {
  try {
    const url = new URL(urlStr);
    if (url.protocol !== "https:") return false;
    return ALLOWED_DOMAINS.some(
      (domain) => url.hostname === domain || url.hostname.endsWith("." + domain)
    );
  } catch {
    return false;
  }
}
function applySecurity() {
  electron.app.on("web-contents-created", (_, contents) => {
    contents.setWindowOpenHandler(({ url }) => {
      if (isAllowedUrl(url)) {
        void electron.shell.openExternal(url);
      }
      return { action: "deny" };
    });
    contents.on("will-navigate", (event, url) => {
      if (url.startsWith("file://")) return;
      if (!isAllowedUrl(url)) {
        event.preventDefault();
        void electron.shell.openExternal(url);
      }
    });
    contents.on("will-attach-webview", (event, webPreferences, params) => {
      if (params.src && !isAllowedUrl(params.src)) {
        console.error(`[Security] Blocked webview with disallowed src: ${params.src}`);
        event.preventDefault();
        return;
      }
      webPreferences.nodeIntegration = false;
      webPreferences.nodeIntegrationInSubFrames = false;
      webPreferences.contextIsolation = true;
      const expectedPreload = path.normalize(
        path.resolve(path.join(__dirname, "../preload/webview.js"))
      );
      if (webPreferences.preload) {
        const requestedPreload = path.normalize(
          decodeURIComponent(
            webPreferences.preload.replace(/^file:\/\//, "")
          )
        );
        if (requestedPreload !== expectedPreload) {
          console.warn("[Security] Replaced webview preload with trusted path");
        }
      }
      webPreferences.preload = `file://${expectedPreload}`;
      webPreferences.webSecurity = true;
      webPreferences.allowRunningInsecureContent = false;
    });
  });
  electron.BrowserWindow.getAllWindows().forEach((win) => {
    win.webContents.session.webRequest.onHeadersReceived((details, callback) => {
      callback({
        responseHeaders: {
          ...details.responseHeaders,
          "X-Frame-Options": ["DENY"],
          "X-Content-Type-Options": ["nosniff"]
        }
      });
    });
  });
}
process.on("uncaughtException", (err) => {
  console.error("[Main] uncaughtException:", err);
});
process.on("unhandledRejection", (reason) => {
  console.error("[Main] unhandledRejection:", reason);
});
const gotLock = electron.app.requestSingleInstanceLock();
if (!gotLock) {
  electron.app.quit();
  process.exit(0);
}
electron.app.on("second-instance", () => {
  const win = getMainWindow();
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});
if (process.platform === "linux") {
  electron.app.commandLine.appendSwitch("no-sandbox");
  electron.app.commandLine.appendSwitch("disable-setuid-sandbox");
  if (process.env.WAYLAND_DISPLAY) {
    electron.app.commandLine.appendSwitch("ozone-platform-hint", "auto");
    electron.app.commandLine.appendSwitch("enable-features", "WaylandWindowDecorations");
  }
}
electron.app.whenReady().then(async () => {
  console.log("[Main] App ready, electron version:", process.versions.electron);
  try {
    configureSession();
  } catch (e) {
    console.error("[Main] configureSession error:", e);
  }
  try {
    applySecurity();
  } catch (e) {
    console.error("[Main] applySecurity error:", e);
  }
  try {
    registerIpcHandlers();
  } catch (e) {
    console.error("[Main] registerIpcHandlers error:", e);
  }
  try {
    await createWindow();
    console.log("[Main] Window created");
  } catch (e) {
    console.error("[Main] createWindow error:", e);
  }
  try {
    createTray();
  } catch (e) {
    console.warn("[Main] Tray error (non-fatal):", e);
  }
  electron.app.on("activate", () => {
    if (electron.BrowserWindow.getAllWindows().length === 0) void createWindow();
  });
}).catch((e) => {
  console.error("[Main] whenReady error:", e);
});
electron.app.on("window-all-closed", () => {
});
electron.app.on("before-quit", () => {
  destroyTray();
});
