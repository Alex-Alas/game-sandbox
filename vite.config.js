import { defineConfig } from 'vite';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { downcastleRelay } from './games/downcastle/server/vite-plugin.js';

/** Solo en desarrollo: junta en un archivo local las notas que se dejan en el museo de DAYBREAKERS. */
const notasMuseo = () => ({ name: 'daybreakers-notas', apply: 'serve', configureServer(s) { const f = resolve(import.meta.dirname, 'games/daybreakers/notas.local.json'); s.ws.on('daybreakers:notas', (n) => { if (!Array.isArray(n)) return; let ya = []; try { ya = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : []; } catch { ya = []; } const k = new Set(ya.map((x) => JSON.stringify(x))), nuevas = n.slice(0, 500).filter((x) => x && typeof x.texto === 'string' && !k.has(JSON.stringify(x))); if (nuevas.length) writeFileSync(f, JSON.stringify([...ya, ...nuevas], null, 1)); }); } });
// Multi-página: cada juego vive en games/<nombre>/index.html
// BASE_PATH lo fija el workflow de GitHub Pages (/game-sandbox/); en local queda '/'
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  server: { port: +process.env.PORT || 5173, open: false }, // PORT: otra sesión de vista previa
  plugins: [downcastleRelay(), notasMuseo()], // salas de DOWNCASTLE en /downcastle-ws (dev y preview)
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 6000, // rapier3d-compat incrusta su WASM (~4 MB)
    rollupOptions: {
      input: {
        hub: resolve(import.meta.dirname, 'index.html'),
        elytra: resolve(import.meta.dirname, 'games/elytra/index.html'),
        downcastle: resolve(import.meta.dirname, 'games/downcastle/index.html'),
        vortice: resolve(import.meta.dirname, 'games/vortice/index.html'),
        lucero: resolve(import.meta.dirname, 'games/lucero/index.html'),
        hyperflowgeon: resolve(import.meta.dirname, 'games/hyperflowgeon/index.html'),
        catapum: resolve(import.meta.dirname, 'games/catapum/index.html'),
        bananazo: resolve(import.meta.dirname, 'games/bananazo/index.html'),
        flechazo: resolve(import.meta.dirname, 'games/flechazo/index.html'),
        filo: resolve(import.meta.dirname, 'games/filo/index.html'),
        grisu: resolve(import.meta.dirname, 'games/grisu/index.html'),
        chibolazo: resolve(import.meta.dirname, 'games/chibolazo/index.html'),
        abismo: resolve(import.meta.dirname, 'games/abismo/index.html'),
        chispazo: resolve(import.meta.dirname, 'games/chispazo/index.html'),
        blunder: resolve(import.meta.dirname, 'games/blunder/index.html'),
        daybreakers: resolve(import.meta.dirname, 'games/daybreakers/index.html'),
        ascenso: resolve(import.meta.dirname, 'games/ascenso/index.html'),
        sarna: resolve(import.meta.dirname, 'games/sarna/index.html'),
        atlasDemo: resolve(import.meta.dirname, 'games/atlas-demo/index.html'),
      },
    },
  },
});
