const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopAPI', {
  isElectron: true,
  setIgnoreMouse: (ignore) => ipcRenderer.send('pet:ignore-mouse', !!ignore),
  syncTrayState: (state) => ipcRenderer.send('pet:sync-state', state),
  onCursorMove: (cb) => ipcRenderer.on('desktop:cursor', (_, pos) => cb(pos)),
  onWindowOpened: (cb) => ipcRenderer.on('desktop:window-opened', (_, info) => cb(info)),
  onTrayAction: (cb) => ipcRenderer.on('tray:action', (_, action) => cb(action)),
  onBoundsChanged: (cb) => ipcRenderer.on('desktop:bounds', (_, bounds) => cb(bounds)),
});
