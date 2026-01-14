
const { app, BrowserWindow, Tray, Menu, ipcMain, nativeImage } = require('electron');
const path = require('path');

const iconPath = path.join(__dirname, 'icon.png');
let tray = null;
let mainWindow = null;
const trayIcons = { work: null, break: null };

const trayIconSvgs = {
  work: `
<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 18 18">
  <circle cx="9" cy="9" r="7" stroke="black" stroke-width="1.5" fill="none"/>
  <path d="M9 5.2V9L11.8 10.6" stroke="black" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`.trim(),
  break: `
<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 18 18">
  <path d="M4 6h8v4a4 4 0 0 1-4 4h0a4 4 0 0 1-4-4V6z" stroke="black" stroke-width="1.5" fill="none" stroke-linejoin="round"/>
  <path d="M12 7.5h2a2 2 0 0 1 0 4h-2" stroke="black" stroke-width="1.5" fill="none" stroke-linejoin="round"/>
  <path d="M4 14.5h10" stroke="black" stroke-width="1.5" stroke-linecap="round"/>
</svg>
`.trim()
};

const createTrayIcon = (svg) => {
  const dataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  const image = nativeImage.createFromDataURL(dataUrl);
  if (typeof image.setTemplateImage === 'function') {
    image.setTemplateImage(true);
  }
  return image;
};

const updateTrayStatus = (payload) => {
  if (!tray || !payload) return;
  const title = payload.time || '';
  tray.setTitle(title);

  const isWork = payload.mode === 'Work';
  const nextIcon = isWork ? trayIcons.work : trayIcons.break;
  if (nextIcon) {
    tray.setImage(nextIcon);
  }

  if (payload.mode && typeof payload.isActive === 'boolean') {
    const stateLabel = payload.isActive ? 'Running' : 'Paused';
    tray.setToolTip(`PomoTag - ${payload.mode} - ${stateLabel}`);
  }
};

const createTray = () => {
  if (tray || process.platform !== 'darwin') return;

  trayIcons.work = createTrayIcon(trayIconSvgs.work);
  trayIcons.break = createTrayIcon(trayIconSvgs.break);
  tray = new Tray(trayIcons.work || nativeImage.createFromPath(iconPath));
  tray.setToolTip('PomoTag');
  tray.setContextMenu(Menu.buildFromTemplate([
    {
      label: 'Show PomoTag',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      }
    },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() }
  ]));
  tray.on('click', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
};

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

  mainWindow = win;

  // In production, we load index.html
  win.loadFile(path.join(__dirname, 'index.html'));
  win.on('closed', () => {
    mainWindow = null;
  });
  
  // Optional: open devtools in development
  // win.webContents.openDevTools();
}

app.whenReady().then(() => {
  if (process.platform === 'darwin') {
    app.dock.setIcon(iconPath);
  }
  createTray();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

ipcMain.on('timer:update', (_event, payload) => {
  updateTrayStatus(payload);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
