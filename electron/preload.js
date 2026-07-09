const { contextBridge, ipcRenderer } = require('electron');

// Config do banco (nome, cores, logo, endereço do servidor) vinda do main.
const banco = ipcRenderer.sendSync('banco:config');

contextBridge.exposeInMainWorld('banco', banco);
contextBridge.exposeInMainWorld('api', {
  request: (req) => ipcRenderer.invoke('api:request', req),
});
