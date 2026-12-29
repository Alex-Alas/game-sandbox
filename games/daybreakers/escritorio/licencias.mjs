// Los avisos de lo ajeno que viaja con el juego: three.js, uqr y las letras van adentro; Electron y Chromium traen los suyos aparte.
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
const raiz = resolve(import.meta.dirname, '../../..');
const LETRAS = resolve(import.meta.dirname, '../src/ui/letras');
export const licencias = () => [...['three', 'uqr'].map((n) => { const v = JSON.parse(readFileSync(resolve(raiz, 'node_modules', n, 'package.json'), 'utf8')).version; return `${n} ${v}\n\n${readFileSync(resolve(raiz, 'node_modules', n, 'LICENSE'), 'utf8').trim()}\n`; }), ...readdirSync(LETRAS).filter((f) => f.endsWith('.txt')).map((f) => `${f.slice(0, -4)}\n\n${readFileSync(resolve(LETRAS, f), 'utf8').trim()}\n`)].join(`\n${'-'.repeat(70)}\n\n`);
