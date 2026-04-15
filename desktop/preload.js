const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopApi', {
  scanWifi: () => ipcRenderer.invoke('scanner:wifi'),
  scanBle: (durationMs) => ipcRenderer.invoke('scanner:ble', durationMs),
  loadFingerprints: () => ipcRenderer.invoke('storage:load'),
  saveFingerprint: (entry) => ipcRenderer.invoke('storage:save', entry),
  deleteFingerprint: (id) => ipcRenderer.invoke('storage:delete', id),
  clearAllFingerprints: () => ipcRenderer.invoke('storage:clear'),
  exportCsv: (fingerprints) => ipcRenderer.invoke('storage:exportCsv', fingerprints)
});
