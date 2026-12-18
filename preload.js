'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('ArjNative', { exitApp: () => ipcRenderer.send('arj:exit') });
