// Hornea las viñetas de src/juego/vinetas.js a public/standofflimits/pretextos/<id>.webp. Con `npm run dev` andando: node games/standofflimits/tools/vinetas.mjs [id …]
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright'), sal = join(import.meta.dirname, '../../../public/standofflimits/pretextos'); mkdirSync(sal, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 320, height: 180 } }); p.on('pageerror', e => { console.error(e.message); process.exitCode = 1; });
await p.goto(`http://localhost:${process.env.PORT ?? 5173}/games/standofflimits/?ya&calidad=1`); await p.waitForSelector('#carga.ya', { state: 'attached' });
const l = await p.evaluate(() => { __standofflimits.manual = true; return __standofflimits.vinetas(); }), pide = process.argv.slice(2);
for (const id of pide.length ? pide : l) { const d = await p.evaluate((id) => __standofflimits.vineta(id), id); writeFileSync(join(sal, `${id}.webp`), Buffer.from(d.split(',')[1], 'base64')); }
await b.close(); console.log(`${(pide.length ? pide : l).length} viñetas`);
