// Mide la integración jugando partidas de bots 2 contra 2, no opinando.  node games/standofflimits/tools/integra.mjs [partidas por celda=80] [--escribe]
//   pretexto × modo: una persona trae el pretexto y las otras tres nada (la ventaja normal tras perder un capítulo); se cambian lados y papeles para que el sesgo del modo se cancele.
//   Una celda está integrada si: TERMINA (sin números rotos ni pasarse de tiempo), VIVE (el pretexto trabaja al menos 0,5 veces por partida)
//   y es JUSTA (su bando gana entre 40 y 88 %; sin cartas la simetría da 50).
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PRETEXTOS, MODOS, INTERRUPCIONES, RUMORES, FAMOSOS } from '../src/datos.js';
import { juega, REGLA } from '../src/sim.js';

const sano = (s) => s.js.every(j => [j.x, j.y, j.z, j.hp, j.vx, j.vz].every(Number.isFinite)) && s.t <= REGLA[s.modo].seg * 1.55;
const claves = (id) => { const c = PRETEXTOS.find(p => p.id === id).cambios; return [...Object.keys(c.suma), ...Object.keys(c.mult)]; };
export function celda(tipo, id, modo, N) {
  let gana = 0, bien = 0, vive = 0, seg = 0, ok = 0, tot = 0; const cartas = tipo === 'famoso' ? FAMOSOS.find(f => f.id === id).de : tipo === 'pretexto' ? [id] : [], por = cartas.map(() => 0);
  for (let n = 0; n < N; n++) {
    const lado = n & 1, cruza = !!(n & 2), con = n & 4 ? [cartas, []] : [[], cartas], sin = [[], []];
    const s = juega({ modo, semilla: 1000 + n * 17, cruza, bandos: lado ? [sin, con] : [con, sin], rumores: tipo === 'rumor' ? [id] : [], interrumpe: tipo === 'interrupcion' ? id : null });
    gana += s.fin.gana === lado; bien += sano(s); seg += s.t; for (const [, g] of s.gano) { tot++; ok += g; }
    cartas.forEach((c, i) => { por[i] += s.js.filter(j => j.eq === lado).reduce((a, j) => a + claves(c).reduce((b, k) => b + (j.uso[k] ?? 0), 0), 0); });
  }
  vive = por.length ? Math.min(...por) / N : 0; return { tipo, id, modo, gana: +(gana / N).toFixed(3), sano: bien === N, vive: +vive.toFixed(2), seg: +(seg / N).toFixed(1), logra: tot ? +(ok / tot).toFixed(2) : null, hubo: tot / N };
}
if (!isMainThread) { parentPort.on('message', ([i, a]) => parentPort.postMessage([i, celda(...a)])); }
else if (process.argv[1].endsWith('integra.mjs')) {
  const N = +process.argv[2] || 160, T = Date.now(), tareas = [], t = (tipo, l, n) => { for (const x of l) for (const m of MODOS) tareas.push([tipo, x.id, m.id, n]); };
  t('pretexto', PRETEXTOS, N); t('famoso', FAMOSOS, Math.ceil(N / 2)); t('interrupcion', INTERRUPCIONES, 16); t('rumor', RUMORES, 24); t('base', [{ id: '-' }], N * 2);
  const res = []; let sig = 0;
  await Promise.all(Array.from({ length: availableParallelism() }, () => new Promise(listo => { const w = new Worker(new URL(import.meta.url), { resourceLimits: { maxOldGenerationSizeMb: 400 } }), da = () => sig < tareas.length ? w.postMessage([sig, tareas[sig++]]) : (w.terminate(), listo()); w.on('message', ([i, r]) => { res[i] = r; da(); }); da(); })));
  const base = Object.fromEntries(res.filter(r => r.tipo === 'base').map(r => [r.modo, r.seg]));
  const falla = (r) => { const f = []; if (r.tipo === 'base') return r.sano ? f : ['no termina']; if (!r.sano) f.push('no termina'); if (r.tipo === 'pretexto') { if (r.vive < 0.5) f.push('no vive'); if (r.gana < 0.4) f.push('estorba'); if (r.gana > 0.88) f.push('abusa'); } if (r.tipo === 'famoso') { if (r.vive < 0.5) f.push('no vive'); if (r.gana < 0.4) f.push('estorba'); if (r.gana > 0.95) f.push('abusa'); } if (r.tipo === 'interrupcion') { if (r.hubo < 1) f.push('no llega'); if (!(r.logra >= 0.08)) f.push('imposible'); } if (r.tipo === 'rumor' && (r.seg < base[r.modo] * 0.35 || r.seg > base[r.modo] * 1.8)) f.push('rompe el ritmo'); return f; };
  for (const r of res) r.falla = falla(r);
  const pct = (l) => l.length ? l.filter(r => !r.falla.length).length / l.length : 1, de = (tipo) => res.filter(r => r.tipo === tipo), resumen = {};
  for (const [tipo, l] of [['pretexto', PRETEXTOS], ['famoso', FAMOSOS], ['interrupcion', INTERRUPCIONES], ['rumor', RUMORES]]) { const c = de(tipo); resumen[tipo] = { celdas: c.length, global: +pct(c).toFixed(4), porElemento: Object.fromEntries(l.map(x => [x.id, +pct(c.filter(r => r.id === x.id)).toFixed(3)])), porModo: Object.fromEntries(MODOS.map(m => [m.id, +pct(c.filter(r => r.modo === m.id)).toFixed(3)])) }; }
  resumen.total = +pct(res).toFixed(4); const partidas = tareas.reduce((a, t) => a + t[3], 0);
  console.log(`${partidas} partidas en ${((Date.now() - T) / 1000).toFixed(0)} s · total ${(resumen.total * 100).toFixed(1)} %`); for (const k of ['pretexto', 'famoso', 'interrupcion', 'rumor']) { const r = resumen[k], bajo = (o) => Object.entries(o).filter(([, v]) => v < 0.9).map(([a, v]) => `${a} ${v}`).join(', '); console.log(`${k.padEnd(13)}${(r.global * 100).toFixed(1)} %  bajo 90 → elementos: ${bajo(r.porElemento) || 'ninguno'} · modos: ${bajo(r.porModo) || 'ninguno'}`); }
  for (const r of res) if (r.falla.length) console.log(' ', r.tipo, r.id, r.modo, r.falla.join('+'), `gana ${r.gana} vive ${r.vive} logra ${r.logra}`);
  if (process.argv.includes('--escribe')) { const orden = (tipo, l, f) => Object.fromEntries(l.map(x => [x.id, MODOS.map(m => f(res.find(r => r.tipo === tipo && r.id === x.id && r.modo === m.id)))])); writeFileSync(join(import.meta.dirname, '../src/integracion.js'), '// Generado por tools/integra.mjs --escribe. No editar a mano.\nexport default ' + JSON.stringify({ partidas, porCelda: N, resumen, modos: MODOS.map(m => m.id), segundos: base, pretextos: orden('pretexto', PRETEXTOS, r => [r.gana, r.vive, r.falla.join('+')]), famosos: orden('famoso', FAMOSOS, r => [r.gana, r.falla.join('+')]), interrupciones: orden('interrupcion', INTERRUPCIONES, r => [r.logra, r.falla.join('+')]), rumores: orden('rumor', RUMORES, r => [r.seg, r.falla.join('+')]) }) + ';\n'); }
}
