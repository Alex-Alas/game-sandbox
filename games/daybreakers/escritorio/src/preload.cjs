// Lo único que el juego puede pedirle a la aplicación.
const { contextBridge, ipcRenderer } = require('electron');
const datos = ipcRenderer.sendSync('arranque'); // una sola vez, antes de dibujar nada: el guardado tiene que estar al abrir
contextBridge.exposeInMainWorld('escritorio', {
  version: datos.version, web: datos.web, guardado: datos.guardado, nube: datos.nube, dentro: datos.dentro,
  guardar: (t) => ipcRenderer.send('guardar', String(t)),
  listo: () => ipcRenderer.send('listo'),
  salir: () => ipcRenderer.send('salir'),
  pantalla: () => ipcRenderer.send('pantalla'),
  entra: () => ipcRenderer.invoke('entra'),
  olvida: () => ipcRenderer.invoke('olvida'),
  trae: () => ipcRenderer.invoke('trae'),
  lleva: (t, rev) => ipcRenderer.invoke('lleva', String(t), Number(rev)),
  alActualizar: (f) => { ipcRenderer.on('actualizado', (_e, v) => f(String(v))); },
});
