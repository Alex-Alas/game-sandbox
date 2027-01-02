// Hornea las imágenes de la interfaz en public/standofflimits/: una viñeta por pretexto (a color y en linograbado de una tinta) y un cartel por lugar.
// Con `npm run dev` andando: node games/standofflimits/tools/vinetas.mjs [lugares | ropa | id …]
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { MODOS } from '../src/datos.js';
const { chromium } = createRequire(import.meta.url)('playwright'), sal = join(import.meta.dirname, '../../../public/standofflimits'), pide = process.argv.slice(2), lug = !pide.length || pide[0] === 'lugares', rop = !pide.length || pide[0] === 'ropa'; for (const c of ['pretextos', 'lugares', 'ropa']) mkdirSync(join(sal, c), { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 420, height: 300 } }); p.on('pageerror', e => { console.error(e.message); process.exitCode = 1; });
await p.goto(`http://localhost:${process.env.PORT ?? 5173}/games/standofflimits/?ya&calidad=1`); await p.waitForSelector('#carga.ya', { state: 'attached' }); await p.evaluate(() => { __standofflimits.manual = true; });
const guarda = (c, n, d) => writeFileSync(join(sal, c, `${n}.webp`), Buffer.from(d.split(',')[1], 'base64'));
const todos = await p.evaluate(() => __standofflimits.vinetas()), l = ['lugares', 'ropa'].includes(pide[0]) ? [] : pide.length ? pide : todos;
for (const id of l) { const [a, s] = await p.evaluate(async (id) => {
  const u = __standofflimits.vineta(id), im = new Image(); im.src = u; await im.decode(); const w = 126, h = 102, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 3, 3, w - 6, h - 6); const d = x.getImageData(0, 0, w, h), o = x.createImageData(w, h), A = (i, j) => i < 0 || j < 0 || i >= w || j >= h ? 0 : d.data[(j * w + i) * 4 + 3] / 255, L = (i, j) => { const k = (j * w + i) * 4; return (d.data[k] * 0.35 + d.data[k + 1] * 0.55 + d.data[k + 2] * 0.1) / 255; };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let m = 0; for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) if (q * q + r * r < 6) m = Math.max(m, A(i + q, j + r)); const luz = A(i, j) > 0.9 ? Math.max(0, Math.min(1, (L(i, j) - 0.5) * 9)) : 0, k = (j * w + i) * 4; o.data[k] = 42 + 213 * luz; o.data[k + 1] = 18 + 226 * luz; o.data[k + 2] = 51 + 169 * luz; o.data[k + 3] = m * 255; } x.putImageData(o, 0, 0); return [u, c.toDataURL('image/webp', 0.9)]; }, id); guarda('pretextos', id, a); guarda('pretextos', `${id}-s`, s); }
if (lug) for (const m of MODOS) guarda('lugares', m.id, await p.evaluate((id) => __standofflimits.lugar(id), m.id));
if (rop) for (const [k, id] of await p.evaluate(() => __standofflimits.ropa())) guarda('ropa', `${k}-${id}`, await p.evaluate(([k, id]) => __standofflimits.pieza(k, id), [k, id]));
await b.close(); console.log(`${l.length} viñetas${rop ? ', ropero' : ''}${lug ? ` y ${MODOS.length} lugares` : ''}`);
