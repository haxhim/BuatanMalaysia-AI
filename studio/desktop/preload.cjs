const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld(
  "desktop",
  Object.freeze({
    action: (type, value) => ipcRenderer.invoke("studio:action", type, value),
    listen: (fn) =>
      ipcRenderer.on("studio:state", (_event, state) => fn(state)),
  }),
);
