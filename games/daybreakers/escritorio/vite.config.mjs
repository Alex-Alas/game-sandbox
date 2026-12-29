// El juego completo, solo y sin los demás: lo que se mete adentro de la aplicación.
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
const raiz = resolve(import.meta.dirname, '../../..');
export default defineConfig({
  root: raiz, base: '/', publicDir: false,
  define: { __EDICION__: '"completa"', __TIENDA__: '""', __ANUNCIOS__: '""' },
  build: { target: 'es2022', outDir: resolve(import.meta.dirname, 'web'), emptyOutDir: true, chunkSizeWarningLimit: 6000, rollupOptions: { input: resolve(raiz, 'games/daybreakers/index.html') } },
});
