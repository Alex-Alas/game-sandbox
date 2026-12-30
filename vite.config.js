import { defineConfig } from 'vite';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { downcastleRelay } from './games/downcastle/server/vite-plugin.js';

/** Solo en desarrollo: junta en un archivo local las notas que se dejan en el museo de DAYBREAKERS. */
const notasMuseo = () => ({ name: 'daybreakers-notas', apply: 'serve', configureServer(s) { const f = resolve(import.meta.dirname, 'games/daybreakers/notas.local.json'); s.ws.on('daybreakers:notas', (n) => { if (!Array.isArray(n)) return; let ya = []; try { ya = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : []; } catch { ya = []; } const k = new Set(ya.map((x) => JSON.stringify(x))), nuevas = n.slice(0, 500).filter((x) => x && typeof x.texto === 'string' && !k.has(JSON.stringify(x))); if (nuevas.length) writeFileSync(f, JSON.stringify([...ya, ...nuevas], null, 1)); }); } });
// Multi-página: cada games/<nombre>/index.html es un juego y entra solo al build
const juegos = Object.fromEntries(readdirSync(resolve(import.meta.dirname, 'games')).map(g => [g, resolve(import.meta.dirname, `games/${g}/index.html`)]).filter(([, f]) => existsSync(f)));
const extras = { 'standofflimits-libro': resolve(import.meta.dirname, 'games/standofflimits/libro.html') }; // páginas que acompañan a un juego
// BASE_PATH lo fija el workflow de GitHub Pages (/game-sandbox/); en local queda '/'
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  // DRAWN APART: EDICION=demo recorta a dos personajes; TIENDA es la página de compra y ANUNCIOS el proveedor (games/daybreakers/src/edicion.ts)
  define: { __EDICION__: JSON.stringify(process.env.EDICION ?? 'completa'), __TIENDA__: JSON.stringify(process.env.TIENDA ?? ''), __ANUNCIOS__: JSON.stringify(process.env.ANUNCIOS ?? '') },
  server: { port: +process.env.PORT || 5173, open: false }, // PORT: otra sesión de vista previa
  plugins: [downcastleRelay(), notasMuseo()], // salas de DOWNCASTLE en /downcastle-ws (dev y preview)
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 6000, // rapier3d-compat incrusta su WASM (~4 MB)
    rollupOptions: {
      input: { hub: resolve(import.meta.dirname, 'index.html'), ...juegos, ...extras },
    },
  },
});
