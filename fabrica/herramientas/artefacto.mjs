// Junta un juego de la fábrica en una carpeta lista para un artefacto de claude.ai (sin compilar: módulos sueltos y three desde jsdelivr).
//   node fabrica/herramientas/artefacto.mjs <id> <carpeta> "<descripción para la búsqueda>"
import { cpSync, mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const [id, sal, desc] = process.argv.slice(2), raiz = join(import.meta.dirname, '../..'), J = join(raiz, 'games', id); if (!desc) { console.error('Uso: node fabrica/herramientas/artefacto.mjs <id> <carpeta> "<descripción>"'); process.exit(1); }
const v = JSON.parse(readFileSync(join(raiz, 'node_modules/three/package.json'))).version, base = `https://cdn.jsdelivr.net/npm/three@${v}/build/three.module.js`;
mkdirSync(sal, { recursive: true }); cpSync(join(raiz, 'fabrica/kit'), join(sal, 'fabrica/kit'), { recursive: true }); cpSync(join(raiz, 'fabrica/escenas'), join(sal, 'fabrica/escenas'), { recursive: true }); cpSync(join(J, 'src'), join(sal, `games/${id}/src`), { recursive: true });
const pub = join(raiz, 'public', id); if (existsSync(pub)) for (const f of readdirSync(pub, { recursive: true })) if (/\.(json|woff2|png|webp)$/.test(f)) cpSync(join(pub, f), join(sal, f));
if (!existsSync(join(sal, 'modelos.json'))) cpSync(join(raiz, 'public/sarna/modelos.json'), join(sal, 'modelos.json')); // juego nuevo, todavía con modelos prestados
const refs = join(raiz, 'public/refs'); if (id === 'sarna' && existsSync(refs)) cpSync(refs, join(sal, 'refs'), { recursive: true }); // solo la galería las usa
let h = readFileSync(join(J, 'index.html'), 'utf8').replace(/<link rel="stylesheet" href="\.\/([^"]+)"[^>]*>/g, (_, f) => `<style>\n${readFileSync(join(J, f), 'utf8').replace(/url\(\/[^/]+\/([^)]+)\)/g, (_, u) => `url(data:font/woff2;base64,${readFileSync(join(pub, u)).toString('base64')})`)}</style>`);
h = h.replace(/(<title>.*?<\/title>)/, `$1\n<meta name="claude:search" content="${desc.replaceAll('"', '&quot;')}">\n<script type="importmap">{"imports":{"three":"${base}"}}</script>\n<script>globalThis.MODELOS='./modelos.json';globalThis.REFS='./refs/'</script>`).replaceAll('"./src/', `"./games/${id}/src/`);
writeFileSync(join(sal, 'index.html'), h); console.log(readdirSync(sal, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => join(f.parentPath, f.name)).join('\n'));
