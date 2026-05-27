"use strict";
const electron = require("electron");
const path = require("path");
const fs = require("fs");
const os = require("os");
const WINDOW_DEFAULTS = {
  width: 1280,
  height: 800,
  minWidth: 800,
  minHeight: 600
};
let mainWindow = null;
let isQuitting = false;
const settingsPath = path.join(electron.app.getPath("userData"), "window-state.json");
function loadWindowBounds() {
  try {
    if (fs.existsSync(settingsPath)) {
      return JSON.parse(
        fs.readFileSync(settingsPath, "utf8")
      );
    }
  } catch {
    console.warn("[Window] Failed loading window state");
  }
  return {
    ...WINDOW_DEFAULTS,
    x: 0,
    y: 0,
    maximized: true
  };
}
function saveWindowBounds(win) {
  try {
    const bounds = win.getBounds();
    fs.writeFileSync(
      settingsPath,
      JSON.stringify({
        ...bounds,
        maximized: win.isMaximized()
      }, null, 2)
    );
  } catch {
    console.warn("[Window] Failed saving window state");
  }
}
function boundsVisible(bounds) {
  return electron.screen.getAllDisplays().some((display) => {
    const area = display.bounds;
    return bounds.x >= area.x && bounds.y >= area.y && bounds.x + bounds.width <= area.x + area.width && bounds.y + bounds.height <= area.y + area.height;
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
    title: "WhatsApp",
    show: false,
    autoHideMenuBar: true,
    ...fs.existsSync(iconPath) ? { icon: iconPath } : {},
    webPreferences: {
      partition: "persist:whatsapp",
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
      webSecurity: true,
      allowRunningInsecureContent: false,
      devTools: false,
      spellcheck: false,
      backgroundThrottling: false,
      webgl: true,
      icon: path.join(__dirname, "../../resources/icon.png"),
      acceleratedCanvas: true
    }
  });
  mainWindow.webContents.setUserAgent(
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
  );
  mainWindow.webContents.on(
    "did-finish-load",
    () => {
    }
  );
  mainWindow.webContents.on(
    "did-fail-load",
    (_event, code, desc) => {
      console.error("[Window] did-fail-load:", code, desc);
    }
  );
  mainWindow.webContents.on(
    "render-process-gone",
    (_event, details) => {
      console.error("[Window] render-process-gone:", details);
    }
  );
  mainWindow.webContents.on(
    "unresponsive",
    () => {
      console.error("[Window] Renderer unresponsive");
    }
  );
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    void electron.shell.openExternal(url);
    return {
      action: "deny"
    };
  });
  electron.session.defaultSession.setPermissionRequestHandler(
    (_webContents, permission, callback) => {
      console.log("[Permissions]", permission);
      const allowedPermissions = [
        "media",
        "notifications",
        "fullscreen",
        "clipboard-read",
        "clipboard-sanitized-write"
      ];
      callback(
        allowedPermissions.includes(permission)
      );
    }
  );
  const persistWindow = () => {
    if (mainWindow) {
      saveWindowBounds(mainWindow);
    }
  };
  mainWindow.on("resize", persistWindow);
  mainWindow.on("move", persistWindow);
  mainWindow.on("close", async (event) => {
    if (isQuitting) {
      return;
    }
    event.preventDefault();
    isQuitting = true;
    console.log("Closing app gracefully...");
    setTimeout(() => {
      mainWindow?.destroy();
    }, 1500);
  });
  if (saved.maximized) {
    mainWindow.maximize();
  }
  mainWindow.once("ready-to-show", () => {
    mainWindow?.show();
    mainWindow?.focus();
  });
  try {
    await mainWindow.loadURL(
      "https://web.whatsapp.com"
    );
  } catch (error) {
    console.error("[Window] Failed loading WhatsApp:", error);
  }
  return mainWindow;
}
electron.app.disableHardwareAcceleration();
electron.app.commandLine.appendSwitch(
  "disable-features",
  "WaylandFractionalScaleV1"
);
electron.app.commandLine.appendSwitch(
  "enable-features",
  "WebRTCPipeWireCapturer"
);
electron.app.commandLine.appendSwitch(
  "ozone-platform-hint",
  "auto"
);
electron.app.commandLine.appendSwitch(
  "disable-gpu-sandbox"
);
electron.app.setName("whatsapp-linux");
electron.app.setPath(
  "userData",
  path.join(
    os.homedir(),
    ".config",
    "whatsapp-linux"
  )
);
electron.app.whenReady().then(async () => {
  await createWindow();
});
