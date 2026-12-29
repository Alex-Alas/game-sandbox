// Junta el libro (o el juego, con `juego`) para un artefacto de claude.ai: módulos sueltos y three desde jsdelivr.  node games/standofflimits/tools/artefacto.mjs <carpeta> [juego]
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const J = join(import.meta.dirname, '..'), sal = process.argv[2]; if (!sal) { console.error('Uso: node games/standofflimits/tools/artefacto.mjs <carpeta>'); process.exit(1); }
const v = JSON.parse(readFileSync(join(J, '../../node_modules/three/package.json'))).version, u = `https://cdn.jsdelivr.net/npm/three@${v}/build/three.module.js`;
const LIBRO = 'https://claude.ai/artifact/8ceFn6i1mK7s4bHEiuamUH', juego = process.argv[3] === 'juego', css = juego ? 'juego.css' : 'estilo.css';
mkdirSync(sal, { recursive: true }); cpSync(join(J, 'src'), join(sal, 'src'), { recursive: true }); cpSync(join(J, css), join(sal, css));
const desc = juego ? 'Videojuego Stand-Off-Limits: party game de duelos en tercera persona en un Viejo Oeste mágico, con pueblo para explorar, calibración, lección, doce lugares, 48 pretextos y bots. Se juega con teclado, mando o dedos y guarda notas de quien lo prueba.' : 'Libro pop-up en 3D que presenta el videojuego Stand-Off-Limits, un party game de duelos en un Viejo Oeste mágico, como si fuera su página de tienda. Se pasan páginas, se levantan doce arenas donde bots juegan partidas reales, se prueban 48 mejoras y se puede jugar con teclado o pulgares. Colores planos coral, violeta y turquesa.';
writeFileSync(join(sal, 'index.html'), readFileSync(join(J, juego ? 'index.html' : 'libro.html'), 'utf8').replace(/(<title>.*?<\/title>)/, `$1\n<meta name="claude:search" content="${desc}">\n<script type="importmap">{"imports":{"three":"${u}"}}</script>`));

if (juego) for (const f of ['paneles.js']) { const p = join(sal, 'src/juego', f), a = readFileSync(p, 'utf8'), b = a.replaceAll('./libro.html', LIBRO); if (a === b) throw Error(`${f}: no enlaza al libro`); writeFileSync(p, b); } // en claude.ai el libro es otro artefacto
else { const p = join(sal, 'src/libro/main.js'), a = readFileSync(p, 'utf8'), b = a.replace('href="./"', 'href="https://claude.ai/artifact/KDRXwE8WgzpGvccnX4Y5z2" target="_blank" rel="noopener"'); if (a === b) throw Error('el libro no enlaza al juego'); writeFileSync(p, b); }
