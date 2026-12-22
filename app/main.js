// Rowdy AirMap desktop (Electron) - full version, not a website copy.
// Bundles docs/ locally: full map, live worldwide flights, detail panel,
// trail/route, ATC, settings, bookmarks, playback, search.
// Offline: bundled UI + Chromium HTTP cache for tiles/API + last snapshot
// in localStorage. Same features on Windows, macOS and Linux.
const { app, BrowserWindow, Menu, shell, session, dialog } = require("electron");
const path = require("path");
const fs = require("fs");

const LIVE_URL = "https://rowdy-ai-hq.github.io/Rowdy-FlightRadar/";
const REPO_URL = "https://github.com/Rowdy-AI-HQ/Rowdy-FlightRadar";
let win = null;

function docsIndex() {
  const packaged = path.join(process.resourcesPath || "", "docs", "index.html");
  if (app.isPackaged && fs.existsSync(packaged)) return packaged;
  return path.join(__dirname, "..", "docs", "index.html");
}
function send(action) { if (win && !win.isDestroyed()) win.webContents.send("rowdy-menu", action); }
function buildMenu() {
  const isMac = process.platform === "darwin";
  const template = [
    ...(isMac ? [{ role: "appMenu" }] : []),
    { label: "File", submenu: [
      { label: "Reload Live Flights", accelerator: "CmdOrCtrl+R", click: () => win && win.webContents.reload() },
      { label: "Open Live Website", click: () => shell.openExternal(LIVE_URL) },
      { type: "separator" },
      { label: "Clear Offline Cache", click: async () => {
          await session.defaultSession.clearCache();
          await session.defaultSession.clearStorageData({ storages: ["cachestorage", "serviceworkers"] });
          dialog.showMessageBox(win, { message: "Offline cache cleared. Settings and bookmarks were kept." });
        } },
      { type: "separator" },
      isMac ? { role: "close" } : { role: "quit" }
    ]},
    { label: "View", submenu: [
      { label: "Worldwide View", accelerator: "CmdOrCtrl+0", click: () => send("worldwide") },
      { label: "Pensacola (PNS)", accelerator: "CmdOrCtrl+1", click: () => send("pensacola") },
      { type: "separator" },
      { role: "togglefullscreen" }, { role: "zoomIn" }, { role: "zoomOut" }, { role: "resetZoom" },
      { type: "separator" }, { role: "toggleDevTools" }
    ]},
    { label: "Bookmarks", submenu: [
      { label: "Pensacola (PNS)", click: () => send("pensacola") },
      { label: "Worldwide", click: () => send("worldwide") },
      { label: "All Bookmarks...", click: () => send("bookmarks") }
    ]},
    { label: "Map", submenu: [
      { label: "Satellite", click: () => send("map:satellite") },
      { label: "Streets", click: () => send("map:streets") },
      { label: "Dark", click: () => send("map:dark") },
      { label: "Light", click: () => send("map:light") },
      { type: "separator" },
      { label: "Settings (labels, brightness, day/night)...", click: () => send("settings") }
    ]},
    { label: "Tools", submenu: [
      { label: "Airport Panel (departures/arrivals/on ground/weather)", click: () => send("airport") },
      { label: "Search Flights & Airports", accelerator: "CmdOrCtrl+K", click: () => send("search") },
      { label: "Playback Date/Time", click: () => send("playback") },
      { label: "Nearest ATC Audio", click: () => send("atc") },
      { label: "Settings...", click: () => send("settings") }
    ]},
    { label: "Help", submenu: [
      { label: "Rowdy AirMap on GitHub", click: () => shell.openExternal(REPO_URL) },
      { label: "Live Website", click: () => shell.openExternal(LIVE_URL) },
      { label: "About Rowdy AirMap", click: () => dialog.showMessageBox(win, {
          title: "Rowdy AirMap", message: "Rowdy AirMap " + app.getVersion(),
          detail: "Original worldwide live flight tracker by Rowdy AI.\nUnsigned build: Windows SmartScreen / macOS Gatekeeper may warn on first launch."
        }) }
    ]}
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}
function createWindow() {
  win = new BrowserWindow({
    width: 1440, height: 920, minWidth: 900, minHeight: 600,
    title: "Rowdy AirMap", backgroundColor: "#0b1d33",
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false }
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/liveatc\.net/.test(url)) return { action: "allow", overrideBrowserWindowOptions: { width: 560, height: 700, title: "LiveATC" } };
    shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("did-fail-load", (_e, _code, _desc, url) => {
    if (url && url.startsWith("file:")) win.loadFile(path.join(__dirname, "offline.html"));
  });
  win.loadFile(docsIndex());
}
app.whenReady().then(() => {
  session.defaultSession.setUserAgent(session.defaultSession.getUserAgent() + " RowdyAirMapDesktop/" + app.getVersion());
  buildMenu();
  createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
