// Cuentos enteros de bots con carteles: cuántos se cobran y si cobrar decide la partida. node games/standofflimits/tools/carteles.mjs [cuentos]
import { abre, capitulo, cierra, dice, anota, premio } from '../src/cuento.js';
import { crea, paso } from '../src/sim.js';
export function cuento(semilla, modo = 'bandos', carteles = true, paginas = 5) {
  const n = 4, c = abre({ semilla, reglas: { modo, paginas }, asientos: Array.from({ length: n }, (_, i) => ({ eq: modo === 'todos' ? i : i % 2 })) }), cobros = Array(n).fill(0), puestos = []; let caps = 0;
  while (c.gana == null && caps < 60) {
    const k = capitulo(c); caps++; for (const q of c.cartel) if (q) puestos.push(k.op.modo); const s = crea(k.op), de = (j) => k.asiento.indexOf(j); while (!s.fin) { paso(s); for (const e of s.ev) { const i = anota(c, { ...e, de: de(e.de), a: typeof e.a === 'number' ? de(e.a) : -1, por: de(e.por ?? -1) }); if (i >= 0) cobros[i]++; } }
    const l = cierra(c, s.fin.gana, k.op.modo); for (const { i, tres } of l) dice(c, i, tres[0]); if (carteles) for (const i in c.extra) dice(c, +i, premio(c, +i)[0]);
  }
  return { gana: c.gana, cobros, puestos: puestos.length, caps, eqs: c.eqs, marca: c.marca };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const N = +(process.argv[2] ?? 60); for (const modo of ['bandos', 'todos']) { let mas = 0, hay = 0, co = 0, pu = 0, cerca = [0, 0], cap = [0, 0]; for (let k = 1; k <= N; k++) for (const con of [1, 0]) { const r = cuento(k, modo, !!con); cap[con] += r.caps; const o = [...r.marca].sort((a, b) => b - a); cerca[con] += o[0] - o[1]; if (!con) continue; co += r.cobros.reduce((a, b) => a + b, 0); pu += r.puestos; const eq = {}; r.cobros.forEach((n, i) => { eq[r.eqs[i]] = (eq[r.eqs[i]] ?? 0) + n; }); const t = Math.max(...Object.values(eq)), l = Object.keys(eq).filter(q => eq[q] === t); if (l.length === 1) { hay++; if (+l[0] === r.gana) mas++; } }
    console.log(modo, { cuentos: N, carteles: pu, cobrados: `${(co / pu * 100).toFixed(0)} %`, 'gana quien más cobró': `${(mas / hay * 100).toFixed(0)} % de ${hay} (al azar: ${modo === 'todos' ? 25 : 50} %)`, 'ventaja final con y sin carteles': cerca.map(x => (x / N).toFixed(2)).reverse(), 'capítulos con y sin': cap.map(x => (x / N).toFixed(1)).reverse() }); }
}
