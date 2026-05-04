import { app, BrowserWindow, ipcMain, screen } from "electron";
import * as fs from "fs";
import * as path from "path";

function resolveAppIcon(): string | undefined {
  const iconPath = path.join(__dirname, "icon.png");
  return fs.existsSync(iconPath) ? iconPath : undefined;
}

function createWindow(): void {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  const icon = resolveAppIcon();
  const mainWindow = new BrowserWindow({
    width: Math.floor(width * 0.9),
    height: Math.floor(height * 0.9),
    title: "Markdown Preview",
    frame: false,
    ...(icon ? { icon } : {}),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, "public", "index.html"));
}

app.setName("Markdown Preview");
app.whenReady().then(() => {
  ipcMain.handle("ping", () => "pong from main process");

  const icon = resolveAppIcon();
  if (icon && !app.isPackaged && process.platform === "darwin") {
    app.dock?.setIcon(icon);
  }

  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});