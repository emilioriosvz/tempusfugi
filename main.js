
const { app, BrowserWindow } = require('electron');
const path = require('path');

const iconPath = path.join(__dirname, 'icon.png');

function createWindow() {
  const isMac = process.platform === 'darwin';
  const win = new BrowserWindow({
    width: 900,
    height: 800,
    minWidth: 400,
    minHeight: 600,
    titleBarStyle: isMac ? 'default' : undefined,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
    icon: iconPath
  });

  // In production, we load index.html
  win.loadFile(path.join(__dirname, 'index.html'));
  
  // Optional: open devtools in development
  // win.webContents.openDevTools();
}

app.whenReady().then(() => {
  if (process.platform === 'darwin') {
    app.dock.setIcon(iconPath);
  }
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
