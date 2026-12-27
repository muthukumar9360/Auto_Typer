const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electron', {
  startTyping: (text, delaySecs = 0) => ipcRenderer.invoke('start-typing', text, delaySecs),
  stopTyping: () => ipcRenderer.invoke('stop-typing'),
  onHotkeyStart: (callback) => {
    const subscription = () => callback();
    ipcRenderer.on('hotkey-start', subscription);
    return () => ipcRenderer.removeListener('hotkey-start', subscription);
  }
});
