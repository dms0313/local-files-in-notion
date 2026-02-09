"use strict";const e=require("electron");e.contextBridge.exposeInMainWorld("electron",{ping:()=>e.ipcRenderer.invoke("ping"),getPathForFile:t=>e.webUtils.getPathForFile(t)});
