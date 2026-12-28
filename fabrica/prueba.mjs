// npm test [-- <id> …] → corre las pruebas de cada juego en paralelo. Un juego con tests/*.test.mjs entra solo.
import { spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
const raiz = join(import.meta.dirname, '..'), pide = process.argv.slice(2), archivos = (g) => { const d = join(raiz, 'games', g, 'tests'); return existsSync(d) ? readdirSync(d).filter(f => f.endsWith('.test.mjs')).map(f => `games/${g}/tests/${f}`) : []; };
const juegos = (pide.length ? pide : readdirSync(join(raiz, 'games'))).map(g => [g, archivos(g)]).filter(([g, a]) => a.length || (pide.length && console.error(`${g}: no tiene pruebas`))), mal = [];
if (!juegos.length) process.exit(1);
const cola = juegos.flatMap(([g, a]) => a.map(f => [g, f])), cuenta = {};
const corre = async () => { for (let q; (q = cola.shift());) { const [g, f] = q; await new Promise(listo => { let txt = ''; const h = spawn(process.execPath, ['--test', '--test-reporter=tap', f], { cwd: raiz }); for (const o of [h.stdout, h.stderr]) o.on('data', d => { txt += d; }); h.on('close', c => { const n = +(txt.match(/^# pass (\d+)/m)?.[1] ?? 0); cuenta[g] = (cuenta[g] ?? 0) + n; if (c) { mal.push(f); console.error(`\n✗ ${f}\n${txt}`); } listo(); }); }); } };
await Promise.all(Array.from({ length: Math.max(2, availableParallelism()) }, corre));
for (const [g] of juegos) console.log(`${mal.some(f => f.startsWith(`games/${g}/`)) ? '✗' : '✓'} ${g.padEnd(16)}${cuenta[g]} pruebas bien`);
if (mal.length) { console.error(`\nFallaron: ${mal.join(', ')}`); process.exit(1); }
