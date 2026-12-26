// node fabrica/nuevo.mjs <id> "<Nombre>" → games/<id>/ listo para `npm run dev`
import { cpSync, existsSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const [id, nombre = id] = process.argv.slice(2), raiz = join(import.meta.dirname, '..'), dir = join(raiz, 'games', id ?? '');
if (!/^[a-z][a-z0-9-]*$/.test(id ?? '')) { console.error('Uso: node fabrica/nuevo.mjs <id-en-minusculas> "<Nombre>"'); process.exit(1); }
if (existsSync(dir)) { console.error(`games/${id} ya existe`); process.exit(1); }
cpSync(join(import.meta.dirname, 'plantilla'), dir, { recursive: true });
for (const f of readdirSync(dir, { recursive: true })) if (/\.(html|js|mjs)$/.test(f)) { const p = join(dir, f); writeFileSync(p, readFileSync(p, 'utf8').replaceAll('__NOMBRE__', nombre)); }
const v = join(raiz, 'vite.config.js'), t = readFileSync(v, 'utf8'), ancla = '        atlasDemo:'; if (!t.includes(ancla)) throw Error('vite.config.js cambió: registrá el juego a mano');
writeFileSync(v, t.replace(ancla, `        '${id}': resolve(import.meta.dirname, 'games/${id}/index.html'),\n${ancla}`));
console.log(`Listo: npm run dev → http://localhost:5173/games/${id}/\nFalta: brief en games/${id}/BRIEF.md, modelo propio, tests en package.json y ficha en index.html.`);
