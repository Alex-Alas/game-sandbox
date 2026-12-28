// Uso, con el servidor de desarrollo andando: node arte/iconos.mjs mallas.json carpeta [url] → un PNG de 256 por icono, sin fondo, para agrega.py
import { createRequire } from 'node:module'; import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright'), [de, a, url = 'http://localhost:5173'] = process.argv.slice(2), mallas = JSON.parse(readFileSync(de, 'utf8')), ks = Object.keys(mallas), L = 256; mkdirSync(a, { recursive: true });
const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; }); await p.goto(`${url}/games/daybreakers/arte/iconos.html`); await p.waitForFunction('window.lista');
for (let i = 0; i < ks.length; i += 16) {
  const l = ks.slice(i, i + 16), fotos = await p.evaluate(([m, l, L]) => { window.mallas = m; window.hoja(l, 4, L); const o = document.querySelector('canvas'); return l.map((_, i) => { const c = document.createElement('canvas'); c.width = c.height = L; c.getContext('2d').drawImage(o, (i % 4) * L, Math.floor(i / 4) * L, L, L, 0, 0, L, L); return c.toDataURL('image/png').slice(22); }); }, [Object.fromEntries(l.map((k) => [k, mallas[k]])), l, L]);
  fotos.forEach((f, j) => writeFileSync(join(a, `${l[j]}.png`), Buffer.from(f, 'base64')));
}
await b.close(); console.log(ks.length, 'iconos');
