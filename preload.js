const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  showNotification: (title, body) => {
    if (typeof require !== 'undefined') {
      const { showNotification } = require('./main.js');
      showNotification(title, body);
    }
  }
});
