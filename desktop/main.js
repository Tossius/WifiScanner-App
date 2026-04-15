const path = require('path');
const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const {
  scanWifi,
  scanBle,
  loadFingerprints,
  saveFingerprint,
  deleteFingerprint,
  clearAllFingerprints,
  exportCsv
} = require('./src/electron/services');

const isDev = !app.isPackaged;

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 820,
    minWidth: 980,
    minHeight: 700,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  if (isDev) {
    win.loadURL('http://localhost:5173');
    win.webContents.openDevTools({ mode: 'detach' });
  } else {
    win.loadFile(path.join(__dirname, 'dist', 'index.html'));
  }
}

app.whenReady().then(() => {
  ipcMain.handle('scanner:wifi', async () => scanWifi());
  ipcMain.handle('scanner:ble', async (_event, durationMs = 4000) => scanBle(durationMs));
  ipcMain.handle('storage:load', async () => loadFingerprints(app));
  ipcMain.handle('storage:save', async (_event, entry) => saveFingerprint(app, entry));
  ipcMain.handle('storage:delete', async (_event, id) => deleteFingerprint(app, id));
  ipcMain.handle('storage:clear', async () => clearAllFingerprints(app));
  ipcMain.handle('storage:exportCsv', async (_event, fingerprints) => {
    const selected = await dialog.showSaveDialog({
      title: 'Export RSSI Fingerprints',
      defaultPath: 'rssi_fingerprints.csv',
      filters: [{ name: 'CSV', extensions: ['csv'] }]
    });
    if (selected.canceled || !selected.filePath) {
      return { cancelled: true };
    }
    const pathWritten = await exportCsv(selected.filePath, fingerprints || []);
    return { cancelled: false, path: pathWritten };
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
