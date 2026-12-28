// npm run nuevo -- <id> "<Nombre>" [--estilo <id>] → games/<id>/ jugable, con pruebas, brief y notas. Vite y las pruebas lo encuentran solos.
import { cpSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { VARIANTES } from './kit/variantes.js';

const raiz = join(import.meta.dirname, '..'), args = process.argv.slice(2), i = args.indexOf('--estilo'), estilo = i < 0 ? 'maqueta' : args.splice(i, 2)[1], [id, nombre = id] = args;
const sale = (m) => { console.error(m); process.exit(1); }, lista = () => Object.entries(VARIANTES).map(([k, v]) => `  ${k.padEnd(12)}${v.nombre}: ${v.lema}`).join('\n');
if (!/^[a-z][a-z0-9-]*$/.test(id ?? '')) sale(`Uso: npm run nuevo -- <id-en-minusculas> "<Nombre>" --estilo <estilo>\n\nEstilos:\n${lista()}`);
if (!VARIANTES[estilo]) sale(`No existe el estilo «${estilo}». Están:\n${lista()}`);
const dir = join(raiz, 'games', id); if (existsSync(dir)) sale(`games/${id} ya existe`);

const cambia = { __NOMBRE__: nombre, __ESTILO__: estilo, __LEMA__: `${VARIANTES[estilo].nombre}. ${VARIANTES[estilo].lema}`, __ID__: id };
cpSync(join(import.meta.dirname, 'plantilla'), dir, { recursive: true }); cpSync(join(raiz, 'games/sarna/src/colores.js'), join(dir, 'src/colores.js'));
for (const f of readdirSync(dir, { recursive: true, withFileTypes: true })) if (f.isFile()) { const p = join(f.parentPath, f.name); let t = readFileSync(p, 'utf8'); for (const [k, v] of Object.entries(cambia)) t = t.replaceAll(k, () => p.endsWith('.html') ? v.replaceAll('&', '&amp;').replaceAll('<', '&lt;') : v); writeFileSync(p, t); }
console.log(`Listo: games/${id}/ con el estilo ${VARIANTES[estilo].nombre}.
  npm run dev                    http://localhost:5173/games/${id}/
  npm run prueba -- ${id}
  npm run revisa -- ${id} tira.jpg
Sigue: llenar games/${id}/BRIEF.md. Cuando valga la pena mostrarlo, su ficha en index.html y su línea en CLAUDE.md.`);
