// DRAWN APART de escritorio: una ventana, el juego compilado adentro y nada de internet salvo las salas de a dos y la nube.
const { app, BrowserWindow, Menu, dialog, ipcMain, net, protocol, safeStorage, session, shell } = require('electron');
const fs = require('node:fs'), path = require('node:path');
const { Disco } = require('./disco.cjs'), { Paquetes } = require('./paquetes.cjs'), { Nube } = require('./nube.cjs');
const A = require('../ajustes.json'), ORIGEN = 'app://juego', PAGINA = `${ORIGEN}/games/daybreakers/index.html`, ITCH = process.argv.includes('--itch'), PRUEBA = process.argv.includes('--prueba');
if (process.env.DRAWN_APART_DATOS) app.setPath('userData', path.resolve(process.env.DRAWN_APART_DATOS));
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, codeCache: true } }]); // el origen no se cambia nunca más: de él cuelga lo que guarda la página
if (!process.argv.includes('--placa-integrada')) app.commandLine.appendSwitch('force_high_performance_gpu'); // en portátiles con dos placas, la buena
app.commandLine.appendSwitch('ignore-gpu-blocklist'); // en Linux Chromium desconfía de controladores que andan bien
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.txt': 'text/plain; charset=utf-8' };
const CSP = "default-src 'none'; script-src 'self'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob:; connect-src 'self' data: blob: wss://downcastle.libre-flow.workers.dev; base-uri 'none'; form-action 'none'; frame-src 'none'";
// En Linux sin llavero, Electron «cifra» con una clave conocida: eso no es un cofre.
const COFRE = { isEncryptionAvailable: () => safeStorage.isEncryptionAvailable() && (process.platform !== 'linux' || safeStorage.getSelectedStorageBackend() !== 'basic_text'), encryptString: (t) => safeStorage.encryptString(t), decryptString: (b) => safeStorage.decryptString(b) };
let ventana = null, disco, paquetes, nube, raiz;

/** Entrega un archivo del juego. Nada fuera de su carpeta. */
async function entrega(req) {
  const u = new URL(req.url); if (u.host !== 'juego' || req.method !== 'GET') return new Response(null, { status: 404 });
  let r; try { r = path.normalize(decodeURIComponent(u.pathname)); } catch { return new Response(null, { status: 400 }); } const f = path.join(raiz, r); if (!f.startsWith(raiz + path.sep)) return new Response(null, { status: 403 });
  try { return new Response(await fs.promises.readFile(f), { headers: { 'content-type': TIPOS[path.extname(f)] ?? 'application/octet-stream', 'content-security-policy': CSP, 'x-content-type-options': 'nosniff', 'cache-control': 'no-cache' } }); } catch { return new Response(null, { status: 404 }); }
}
const mia = (e) => { try { return !!ventana && e.sender === ventana.webContents && e.senderFrame.parent === null && e.senderFrame.url.startsWith(`${ORIGEN}/`); } catch { return false; } };
const cuando = (canal, f) => ipcMain.on(canal, (e, ...a) => { if (mia(e)) f(...a); }), contesta = (canal, f) => ipcMain.handle(canal, (e, ...a) => (mia(e) ? f(...a) : null));
const FORMA = () => path.join(app.getPath('userData'), 'ventana.json');
function forma() { try { const f = JSON.parse(fs.readFileSync(FORMA(), 'utf8')); return { completa: f.completa !== false }; } catch { return { completa: true }; } }
function alternar() { if (!ventana) return; const si = !ventana.isFullScreen(); ventana.setFullScreen(si); try { fs.writeFileSync(FORMA(), JSON.stringify({ completa: si })); } catch { /* no importa */ } }

/** Se cayó: se recarga y, si no llega al título, se abre la aplicación de nuevo una sola vez. A la segunda se avisa: mejor eso que una ventana negra. */
let caidas = 0, vigila = null;
function levanta(w) { clearTimeout(vigila); if (++caidas > 1) { reabre(); return; } vigila = setTimeout(reabre, 45000); setTimeout(() => { if (!w.isDestroyed()) w.reload(); }, 500); }
function reabre() {
  if (PRUEBA) { console.error('se cayó dos veces'); app.exit(1); return; } // que una prueba no pase por bien lo que abrió otra ventana
  if (!process.argv.includes('--otra-vez')) { app.relaunch({ args: [...process.argv.slice(1), '--otra-vez'] }); app.exit(0); return; }
  console.error('no se pudo abrir'); dialog.showErrorBox('DRAWN APART', 'El juego no pudo abrirse en esta computadora. Actualizá los controladores de la placa de video y probá de nuevo. Tu progreso está guardado.'); app.exit(1);
}
function abrir() {
  ventana = new BrowserWindow({ width: 1280, height: 720, minWidth: 800, minHeight: 500, fullscreen: !PRUEBA && forma().completa, show: false, backgroundColor: '#0c0a10', title: 'DRAWN APART', autoHideMenuBar: true, icon: path.join(__dirname, '../arte/icono.png'), webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, webviewTag: false, spellcheck: false, devTools: !app.isPackaged, backgroundThrottling: false } });
  const w = ventana.webContents; ventana.once('ready-to-show', () => { ventana.show(); }); ventana.on('closed', () => { ventana = null; });
  w.on('will-navigate', (e) => { e.preventDefault(); }); w.setWindowOpenHandler(({ url }) => { if (A.tienda && url === A.tienda) void shell.openExternal(url); return { action: 'deny' }; }); w.on('will-attach-webview', (e) => { e.preventDefault(); });
  w.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && !i.isAutoRepeat && (i.key === 'F11' || (i.key === 'Enter' && i.alt))) { e.preventDefault(); alternar(); } });
  w.on('render-process-gone', (_e, d) => { console.error('se cayó la página:', d.reason); if (d.reason !== 'clean-exit') levanta(w); });
  void ventana.loadURL(PAGINA + (PRUEBA ? '?semilla=3' : ''));
}
/** Busca una versión nueva y la deja lista para la próxima vez. */
async function actualizar() { if (ITCH || !app.isPackaged || !A.llavePublica) return; const n = await nube.novedad(); if (!n || !paquetes.interesa(n)) return; const b = await nube.paquete(n); if (b && paquetes.recibe(n, b)) ventana?.webContents.send('actualizado', n.version); }

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (ventana) { if (ventana.isMinimized()) ventana.restore(); ventana.focus(); } });
  app.on('window-all-closed', () => { app.quit(); });
  void app.whenReady().then(() => {
    const d = app.getPath('userData'); disco = new Disco(path.join(d, 'partida')); paquetes = new Paquetes(path.join(d, 'paquetes'), app.getVersion(), A.llavePublica);
    nube = new Nube({ url: A.nube, cliente: A.cliente, archivo: path.join(d, 'cuenta'), cofre: COFRE, abre: (u) => shell.openExternal(u), pide: (u, o) => net.fetch(u, o) });
    raiz = (app.isPackaged && !ITCH && paquetes.elige()) || path.join(__dirname, '../web');
    // Sin menú no hay Ctrl+W ni Ctrl+R que corten una partida. En macOS queda el mínimo para poder salir.
    Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ role: 'appMenu' }, { label: 'Edición', submenu: [{ role: 'copy', label: 'Copiar' }, { role: 'paste', label: 'Pegar' }] }]) : null);
    const s = session.defaultSession, deja = new Set(['pointerLock', 'fullscreen', 'keyboardLock', 'clipboard-sanitized-write']); s.setPermissionRequestHandler((_w, p, f) => { f(deja.has(p)); }); s.setPermissionCheckHandler((_w, p) => deja.has(p)); protocol.handle('app', entrega);
    ipcMain.on('arranque', (e) => { e.returnValue = mia(e) || e.sender === ventana?.webContents ? { version: paquetes.usa ?? app.getVersion(), web: A.web, guardado: disco.lee(), nube: nube.hay, dentro: nube.dentro } : {}; });
    cuando('guardar', (t) => { disco.escribe(t); }); cuando('listo', () => { clearTimeout(vigila); caidas = 0; paquetes.anda(); if (PRUEBA) { console.log('LISTO'); setTimeout(() => app.quit(), 500); } else void actualizar(); }); cuando('salir', () => { app.quit(); }); cuando('pantalla', alternar);
    contesta('entra', async () => { const si = await nube.entra(); if (si) { ventana?.focus(); void actualizar(); } return si; }); contesta('olvida', () => { nube.olvida(); }); contesta('trae', () => nube.trae()); contesta('lleva', (t, r) => nube.lleva(t, r));
    abrir(); if (PRUEBA) setTimeout(() => { console.error('NO LLEGÓ AL TÍTULO'); app.exit(1); }, 240000).unref();
  });
}
