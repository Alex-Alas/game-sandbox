// Arnés de BLUNDER! en Node: juega salas con los bots y resume (GDD §11). Sin opciones corre las cuatro políticas de
// la clase en las salas 1–5 con 8 semillas. Para el Alfil suma una línea con el tiempo lento (s de sim), las contras
// elegidas, los DESPEJES, los JAQUES, los parries al aire y quién le pega más. node games/blunder/tools/simrun.mjs [--clase alfil|caballo
// --pol full,golpe --salas 1-5 --semillas 8 --seg 240 --set CLAVE=v,CLAVE=v --json]
import { cfgOf } from '../src/sim/params.ts';
import { newState, HZ, CLASSES } from '../src/sim/state.ts';
import { step } from '../src/sim/sim.ts';
import { makeBot, CLASS_POLICIES } from '../src/sim/bot.ts';

const fail = msg => { console.error(`simrun: ${msg}`); process.exit(2); };
const arg = (k, d) => {
  const i = process.argv.indexOf('--' + k);
  if (i < 0) return d;
  const v = process.argv[i + 1];
  if (v === undefined || v.startsWith('--')) fail(`falta el valor de --${k}`);
  return v;
};
const cls = arg('clase', 'alfil');
if (!CLASSES.includes(cls)) fail(`clase desconocida «${cls}» (hay ${CLASSES.join(', ')})`);
const POLICIES = CLASS_POLICIES[cls];
const pols = arg('pol', POLICIES.join(',')).split(',');
for (const p of pols) if (!POLICIES.includes(p)) fail(`política desconocida «${p}» para ${cls} (hay ${POLICIES.join(', ')})`);
const salas = arg('salas', '1-5'), m = /^(\d+)(?:-(\d+))?$/.exec(salas);
if (!m) fail(`--salas espera n o a-b, no «${salas}»`);
const r0 = +m[1], r1 = +(m[2] ?? m[1]);
if (!Number.isSafeInteger(r0) || !Number.isSafeInteger(r1) || r0 < 1 || r1 < r0) fail(`--salas: rango inválido «${salas}»`);
const seeds = +arg('semillas', 8), maxSec = +arg('seg', 240), json = process.argv.includes('--json');
if (!Number.isSafeInteger(seeds) || seeds < 1) fail('--semillas espera un entero ≥ 1');
if (!Number.isFinite(maxSec) || maxSec <= 0) fail('--seg espera un número > 0');
const c = cfgOf();
for (const kv of arg('set', '').split(',').filter(Boolean)) {
  const [k, v] = kv.split('=');
  if (!(k in c) || !Number.isFinite(+v)) fail(`--set: «${kv}» no es CLAVE=número de RANGES`);
  c[k] = +v;
}

// Una sala con vida llena (para comparar salas entre sí; la run de verdad arrastra la vida)
function playRoom(pol, room, seed) {
  const s = newState(c, { seed, room, cls });
  const bot = makeBot(pol);
  let steps = 0;
  const t0 = performance.now();
  while (!s.over && s.t < maxSec * HZ) { step(s, c, bot(s, c)); steps++; }
  const st = s.stats, tot = Object.values(st.dmgBy).reduce((a, b) => a + b, 0) || 1;
  return {
    clear: s.over === 'clear', dead: s.over === 'dead', secs: s.t / HZ, hpLost: 1 - s.hero.hp / s.hero.hpMax,
    share: Object.fromEntries(Object.entries(st.dmgBy).map(([k, v]) => [k, v / tot])),
    good: s.notes.filter(n => n.side === 'b' && n.ann.startsWith('!')).length, bad: s.notes.filter(n => n.side === 'b' && n.ann.startsWith('?')).length,
    blunders: st.blunders, cobrados: st.captures + st.promos, fiado: s.dir.fiado, msPerStep: (performance.now() - t0) / steps,
    starved: s.notes.some(n => n.txt === 'Te consumió el Hambre'), thorns: st.thorns, voids: st.voids, cuts: st.cuts, anchored: st.anchored, feints: st.feints,
    bt: st.bt / HZ, qte: st.qte, shoves: st.shoves, interrupts: st.interrupts, jaques: st.jaques, lags: st.lags, hurtBy: st.hurtBy,
  };
}

const rows = [];
for (const pol of pols) for (let room = r0 - 1; room < r1; room++) {
  const rs = Array.from({ length: seeds }, (_, k) => playRoom(pol, room, k + 1));
  const avg = f => rs.reduce((a, r) => a + f(r), 0) / rs.length;
  const share = {}, qte = {}, hurt = {};
  for (const r of rs) for (const [k, v] of Object.entries(r.share)) share[k] = (share[k] ?? 0) + v / rs.length;
  for (const r of rs) for (const [k, v] of Object.entries(r.qte)) qte[k] = (qte[k] ?? 0) + v / rs.length;
  for (const r of rs) for (const [k, v] of Object.entries(r.hurtBy)) hurt[k] = (hurt[k] ?? 0) + v / rs.length;
  rows.push({
    pol, sala: room + 1, limpia: avg(r => +r.clear), muere: avg(r => +r.dead), seg: avg(r => r.secs), vidaPerdida: avg(r => r.hpLost),
    good: avg(r => r.good), bad: avg(r => r.bad), blunders: avg(r => r.blunders), cobrados: avg(r => r.cobrados), fiado: avg(r => r.fiado),
    share, ms: avg(r => r.msPerStep), hambre: avg(r => +r.starved), espinas: avg(r => r.thorns), vacio: avg(r => r.voids), cortes: avg(r => r.cuts), anclado: avg(r => r.anchored), amagos: avg(r => r.feints),
    lento: avg(r => r.bt), qte, hurt, despejes: avg(r => r.shoves), cortados: avg(r => r.interrupts), jaques: avg(r => r.jaques), aire: avg(r => r.lags),
  });
}
if (json) console.log(JSON.stringify(rows, null, 1));
else {
  const pct = v => (v * 100).toFixed(0).padStart(3) + '%';
  console.log(`clase: ${cls}`);
  console.log('política sala limpia muere   seg vida-  !/?       blunders(cobrados) fiado  contras                      reparto del daño');
  for (const r of rows) {
    const sh = Object.entries(r.share).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v).trim()}`).join(', ');
    const co = `esp ${r.espinas.toFixed(1)} vac ${r.vacio.toFixed(1)} anc ${r.anclado.toFixed(1)}` + (cls === 'caballo' ? ` cor ${r.cortes.toFixed(1)} ham ${pct(r.hambre).trim()}` : ` ama ${r.amagos.toFixed(1)}`);
    console.log(`${r.pol.padEnd(8)} ${String(r.sala).padStart(4)}  ${pct(r.limpia)}  ${pct(r.muere)} ${r.seg.toFixed(0).padStart(4)} ${pct(r.vidaPerdida)} ${r.good.toFixed(1).padStart(4)}/${r.bad.toFixed(1).padEnd(5)} ${r.blunders.toFixed(1)}(${r.cobrados.toFixed(1)})         ${r.fiado.toFixed(1).padStart(4)}  ${co.padEnd(28)} ${sh}`);
    if (cls === 'alfil') { // el Alfil: tiempo lento, contras elegidas, DESPEJE (avisos cortados), JAQUES y lo que más le pega
      const q = ['clavada', 'desvio', 'diagonal', 'contra'].map(k => (r.qte[k] ?? 0).toFixed(1)).join('/');
      const hb = Object.entries(r.hurt).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ');
      console.log(`${''.padEnd(14)}lento ${r.lento.toFixed(1)} s · cla/des/dia/sin ${q} · despeje ${r.despejes.toFixed(1)} (cortó ${r.cortados.toFixed(1)}) · jaque ${r.jaques.toFixed(1)} · al aire ${r.aire.toFixed(1)} · le pegan: ${hb}`);
    }
  }
  console.log(`costo del paso: ${(rows.reduce((a, r) => a + r.ms, 0) / rows.length).toFixed(3)} ms`);
}
