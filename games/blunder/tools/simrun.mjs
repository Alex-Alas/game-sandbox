// Arnés de BLUNDER! en Node: juega salas con los bots y resume (GDD §11). Sin opciones corre las cuatro políticas en
// las salas 1–5 con 8 semillas. node games/blunder/tools/simrun.mjs [--pol full,golpe --salas 1-5 --semillas 8 --seg 240 --json]
import { cfgOf } from '../src/sim/params.ts';
import { newState, HZ } from '../src/sim/state.ts';
import { step } from '../src/sim/sim.ts';
import { makeBot, POLICIES } from '../src/sim/bot.ts';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const pols = arg('pol', POLICIES.join(',')).split(',');
const [r0, r1] = arg('salas', '1-5').split('-').map(Number);
const seeds = +arg('semillas', 8), maxSec = +arg('seg', 240), json = process.argv.includes('--json');
const c = cfgOf();

// Una sala con vida llena (para comparar salas entre sí; la run de verdad arrastra la vida)
function playRoom(pol, room, seed) {
  const s = newState(c, { seed, room });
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
  };
}

const rows = [];
for (const pol of pols) for (let room = r0 - 1; room < r1; room++) {
  const rs = Array.from({ length: seeds }, (_, k) => playRoom(pol, room, k + 1));
  const avg = f => rs.reduce((a, r) => a + f(r), 0) / rs.length;
  const share = {};
  for (const r of rs) for (const [k, v] of Object.entries(r.share)) share[k] = (share[k] ?? 0) + v / rs.length;
  rows.push({
    pol, sala: room + 1, limpia: avg(r => +r.clear), muere: avg(r => +r.dead), seg: avg(r => r.secs), vidaPerdida: avg(r => r.hpLost),
    good: avg(r => r.good), bad: avg(r => r.bad), blunders: avg(r => r.blunders), cobrados: avg(r => r.cobrados), fiado: avg(r => r.fiado),
    share, ms: avg(r => r.msPerStep),
  });
}
if (json) console.log(JSON.stringify(rows, null, 1));
else {
  const pct = v => (v * 100).toFixed(0).padStart(3) + '%';
  console.log('política sala limpia muere   seg vida-  !/?       blunders(cobrados) fiado  reparto del daño');
  for (const r of rows) {
    const sh = Object.entries(r.share).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v).trim()}`).join(', ');
    console.log(`${r.pol.padEnd(8)} ${String(r.sala).padStart(4)}  ${pct(r.limpia)}  ${pct(r.muere)} ${r.seg.toFixed(0).padStart(4)} ${pct(r.vidaPerdida)} ${r.good.toFixed(1).padStart(4)}/${r.bad.toFixed(1).padEnd(5)} ${r.blunders.toFixed(1)}(${r.cobrados.toFixed(1)})         ${r.fiado.toFixed(1).padStart(4)}  ${sh}`);
  }
  console.log(`costo del paso: ${(rows.reduce((a, r) => a + r.ms, 0) / rows.length).toFixed(3)} ms`);
}
