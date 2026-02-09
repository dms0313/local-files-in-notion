import { contextBridge, ipcRenderer, webUtils } from 'electron'

contextBridge.exposeInMainWorld('electron', {
    // Add API functions here
    ping: () => ipcRenderer.invoke('ping'),
    getPathForFile: (file: File) => webUtils.getPathForFile(file)
})
