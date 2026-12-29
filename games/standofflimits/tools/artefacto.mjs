// Junta el libro para un artefacto de claude.ai: módulos sueltos y three desde jsdelivr.  node games/standofflimits/tools/artefacto.mjs <carpeta>
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const J = join(import.meta.dirname, '..'), sal = process.argv[2]; if (!sal) { console.error('Uso: node games/standofflimits/tools/artefacto.mjs <carpeta>'); process.exit(1); }
const v = JSON.parse(readFileSync(join(J, '../../node_modules/three/package.json'))).version, u = `https://cdn.jsdelivr.net/npm/three@${v}/build/three.module.js`;
mkdirSync(sal, { recursive: true }); cpSync(join(J, 'src'), join(sal, 'src'), { recursive: true }); cpSync(join(J, 'estilo.css'), join(sal, 'estilo.css'));
const desc = 'Libro pop-up en 3D que presenta el videojuego Stand-Off-Limits, un party game de duelos en un Viejo Oeste mágico, como si fuera su página de tienda. Se pasan páginas, se levantan doce arenas donde bots juegan partidas reales, se prueban 48 mejoras y se puede jugar con teclado o pulgares. Colores planos coral, violeta y turquesa.';
writeFileSync(join(sal, 'index.html'), readFileSync(join(J, 'index.html'), 'utf8').replace(/(<title>.*?<\/title>)/, `$1\n<meta name="claude:search" content="${desc}">\n<script type="importmap">{"imports":{"three":"${u}"}}</script>`));
