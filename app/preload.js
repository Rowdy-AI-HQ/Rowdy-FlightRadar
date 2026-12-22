// Rowdy AirMap desktop preload: native menu -> renderer bridge.
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("rowdyDesktop", {
  platform: process.platform,
  onMenu: (callback) => ipcRenderer.on("rowdy-menu", (_event, action) => callback(action))
});
