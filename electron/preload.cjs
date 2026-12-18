const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('lin', {
  command: (type, value) => ipcRenderer.send('browser:command', { type, ...(value === undefined ? {} : typeof value === 'object' ? value : { value }) }),
  onState: callback => ipcRenderer.on('browser:state', (_event, state) => callback(state)),
  onBookmarkRequest: callback => ipcRenderer.on('browser:bookmark-request', (_event, page) => callback(page)),
  saveBookmark: page => ipcRenderer.send('browser:bookmark-result', page),
  onBookmarkSave: callback => ipcRenderer.on('browser:bookmark-save', (_event, page) => callback(page)),
  onPipResult: callback => ipcRenderer.on('browser:pip-result', (_event, ok) => callback(ok)),
  onAccountResult: callback => ipcRenderer.on('browser:account-result', (_event, result) => callback(result)),
  onAccountSyncData: callback => ipcRenderer.on('browser:account-sync-data', (_event, data) => callback(data)),
  onMaterialUnlockResult: callback => ipcRenderer.on('browser:material-unlock-result', (_event, result) => callback(result)),
  onPageSnapshot: callback => ipcRenderer.on('browser:page-snapshot', (_event, dataUrl) => callback(dataUrl)),
  onFindResult: callback => ipcRenderer.on('browser:find-result', (_event, result) => callback(result)),
  onPromptGroup: callback => ipcRenderer.on('browser:prompt-group', (_event, payload) => callback(payload)),
  onEasterEgg: callback => ipcRenderer.on('browser:easter-egg', (_event, name) => callback(name)),
  onAdminUnlock: callback => ipcRenderer.on('browser:admin-unlock', (_event, result) => callback(result)),
  onSystemStats: callback => ipcRenderer.on('browser:system-stats', (_event, stats) => callback(stats)),
  getTabMedia: () => ipcRenderer.invoke('media:state'),
  controlTabMedia: payload => ipcRenderer.invoke('media:control', payload),
  checkUpdates: () => ipcRenderer.invoke('updates:check')
});
