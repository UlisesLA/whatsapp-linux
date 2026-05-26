"use strict";
const electron = require("electron");
function detectNotificationType(title, body) {
  const combined = `${title} ${body}`.toLowerCase();
  if (combined.includes("incoming video call") || combined.includes("videollamada")) {
    return "video-call";
  }
  if (combined.includes("incoming voice call") || combined.includes("llamada de voz")) {
    return "call";
  }
  if (combined.includes("mentioned you") || combined.includes("te mencionó")) {
    return "mention";
  }
  return "message";
}
const OriginalNotification = window.Notification;
class InterceptedNotification extends OriginalNotification {
  constructor(title, options) {
    super(title, options);
    const body = options?.body ?? "";
    const tag = options?.tag ?? void 0;
    const type = detectNotificationType(title, body);
    electron.ipcRenderer.sendToHost("webview:notification", {
      title,
      body,
      tag,
      type
    });
  }
  // Proxy static permission methods
  static get permission() {
    return "granted";
  }
  static requestPermission() {
    return Promise.resolve("granted");
  }
}
Object.defineProperty(window, "Notification", {
  value: InterceptedNotification,
  writable: false,
  configurable: false
});
function extractUnreadCount(title) {
  const match = /^\((\d+)\)/.exec(title);
  return match ? parseInt(match[1], 10) : 0;
}
let lastBadgeCount = 0;
function onTitleChange() {
  const count = extractUnreadCount(document.title);
  if (count !== lastBadgeCount) {
    lastBadgeCount = count;
    electron.ipcRenderer.sendToHost("webview:badge", { count });
  }
}
const titleObserver = new MutationObserver(onTitleChange);
titleObserver.observe(document.querySelector("title") ?? document.documentElement, {
  subtree: true,
  characterData: true,
  childList: true
});
window.addEventListener("load", onTitleChange);
window.addEventListener("online", () => {
  electron.ipcRenderer.sendToHost("webview:connection", { online: true });
});
window.addEventListener("offline", () => {
  electron.ipcRenderer.sendToHost("webview:connection", { online: false });
});
