// La demo para el navegador, sola y con index.html en la raíz: así la pide itch.io, y sirve igual en cualquier hospedaje. TIENDA es la página de compra; ANUNCIOS, el proveedor (vacío: sin anuncios).
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'vite';
import { licencias } from './licencias.mjs';
const outDir = resolve(import.meta.dirname, 'sale/demo');
await build({ configFile: false, root: resolve(import.meta.dirname, '..'), base: './', publicDir: false, logLevel: 'warn', define: { __EDICION__: '"demo"', __TIENDA__: JSON.stringify(process.env.TIENDA ?? ''), __ANUNCIOS__: JSON.stringify(process.env.ANUNCIOS ?? '') }, build: { target: 'es2022', outDir, emptyOutDir: true, chunkSizeWarningLimit: 6000 } });
writeFileSync(resolve(outDir, 'LICENCIAS.txt'), licencias()); console.log(`${outDir}${process.env.TIENDA ? '' : ' · sin TIENDA: no hay botón de compra'}`);
