"use strict";
const electron = require("electron");
const path = require("path");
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
  // main → renderer
  BADGE_COUNT_UPDATED: "badge:updated",
  FOCUS_WINDOW: "window:focus"
};
const webviewPreloadPath = `file://${path.join(__dirname, "webview.js")}`;
const electronAPI = {
  webviewPreloadPath,
  version: "1.0.0",
  minimizeWindow: () => electron.ipcRenderer.send(IPC.WINDOW_MINIMIZE),
  maximizeWindow: () => electron.ipcRenderer.send(IPC.WINDOW_MAXIMIZE),
  closeWindow: () => electron.ipcRenderer.send(IPC.WINDOW_CLOSE),
  isMaximized: () => electron.ipcRenderer.invoke(IPC.WINDOW_IS_MAXIMIZED),
  showNativeNotification: (payload) => {
    electron.ipcRenderer.send(IPC.SHOW_NOTIFICATION, payload);
  },
  toggleMute: () => electron.ipcRenderer.invoke(IPC.MUTE_TOGGLE),
  isMuted: () => electron.ipcRenderer.invoke(IPC.GET_MUTED),
  openDownloadFolder: () => electron.ipcRenderer.send(IPC.OPEN_DOWNLOAD_FOLDER),
  setDownloadPath: (path2) => electron.ipcRenderer.invoke(IPC.SET_DOWNLOAD_PATH, path2),
  getDownloadPath: () => electron.ipcRenderer.invoke(IPC.GET_DOWNLOAD_PATH),
  setBadgeCount: (count) => electron.ipcRenderer.send(IPC.SET_BADGE_COUNT, count),
  onFocusWindow: (cb) => {
    const handler = () => cb();
    electron.ipcRenderer.on(IPC.FOCUS_WINDOW, handler);
    return () => electron.ipcRenderer.removeListener(IPC.FOCUS_WINDOW, handler);
  },
  onBadgeCountUpdated: (cb) => {
    const handler = (_, count) => cb(count);
    electron.ipcRenderer.on(IPC.BADGE_COUNT_UPDATED, handler);
    return () => electron.ipcRenderer.removeListener(IPC.BADGE_COUNT_UPDATED, handler);
  }
};
electron.contextBridge.exposeInMainWorld("electronAPI", electronAPI);
