// Arnés de BLUNDER! en Node: juega salas con los bots y resume (GDD §11). Sin opciones corre las cuatro políticas de
// la clase en las salas 1–5 con 8 semillas. Para el Alfil suma una línea con el tiempo lento (s de sim), las contras
// elegidas, los DESPEJES, los JAQUES, los parries al aire y quién le pega más. node games/blunder/tools/simrun.mjs [--clase alfil|caballo
// --pol full,golpe --salas 1-5 --semillas 8 --seg 240 --set CLAVE=v,CLAVE=v --json]
// F3: --run juega runs enteras (puertas, premios, tienda, élites, contrajuego, enroque y la Dama) arrastrando el estado,
// hasta morir o terminar --actos actos (1 por defecto); --jefe juega solo la sala de la Dama con vida llena (y
// --tuercas n Tuercas al azar, como si vinieras de una run).
import { cfgOf } from '../src/sim/params.ts';
import { newState, HZ, CLASSES } from '../src/sim/state.ts';
import { step } from '../src/sim/sim.ts';
import { makeBot, CLASS_POLICIES } from '../src/sim/bot.ts';
import { doors, claim, pick, buy, enter, TUERCAS } from '../src/sim/run.ts';
import { phaseOf } from '../src/sim/boss.ts';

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

// Una sala de una run: juega hasta limpiar o morir (con tope de tiempo)
function playOn(s, bot) {
  while (!s.over && s.t < maxSec * HZ) step(s, c, bot(s, c));
  return s.over;
}
// El jugador de la run: puertas y premios con una política simple (curarse si hace falta, si no Tuercas)
function runPolicy(s, rr) {
  const ds = doors(s, c), frac = s.hero.hp / s.hero.hpMax;
  const score = d => d.kind === 'jefe' ? 9 : d.prize === 'tablas' ? (frac < 0.5 ? 5 : 0.5) : d.prize === 'tuerca' ? 3 : d.prize === 'gambito' ? 2 + rr() : d.prize === 'enroque' ? 4 : d.prize === 'contrajuego' ? (frac > 0.3 ? 2.5 : -1) : 1 + rr();
  return ds.reduce((a, b) => score(b) > score(a) ? b : a);
}
function playRun(pol, seed, acts) {
  let k = 0, rr = () => ((Math.sin(seed * 9301 + k++ * 49297) + 1) / 2);
  let s = newState(c, { seed, room: 0, cls });
  const bot = makeBot(pol), log = [];
  let bossT = 0, bossPh = 1, bossHp = 0, castles = 0;
  for (;;) {
    const kind = s.run.kind, n = s.run.n, act = s.run.act;
    const over = playOn(s, bot);
    castles += s.notes.filter(x => x.txt.startsWith('¡ENROQUE')).length;
    if (kind === 'jefe') { const d = s.foes.find(f => f.kind === 'dama'); bossT = s.t / HZ, bossPh = d ? (d.st === 'dead' ? 4 : phaseOf(d)) : 1, bossHp = s.hero.hp / s.hero.hpMax; }
    log.push({ act, n, kind, over: over || 'tiempo', hp: s.hero.hp / s.hero.hpMax });
    if (over !== 'clear') return { log, died: { act, n, kind }, s, bossT, bossPh, bossHp, castles };
    const cl = claim(s, c);
    if (cl.offer) pick(s, c, cl.offer.what, cl.offer.ids[Math.floor(rr() * cl.offer.ids.length)]);
    while (s.hero.hp < s.hero.hpMax * 0.6 && buy(s, c) > 0);
    if (s.run.won >= acts) return { log, died: null, s, bossT, bossPh, bossHp, castles };
    s = enter(s, c, runPolicy(s, rr), seed * 7919 + s.dir.room + 1);
  }
}

if (process.argv.includes('--run') || process.argv.includes('--jefe')) {
  const acts = +arg('actos', 1), jefe = process.argv.includes('--jefe'), nt = +arg('tuercas', 0);
  for (const pol of pols) {
    const rs = [];
    for (let k = 1; k <= seeds; k++) {
      if (!jefe) { rs.push(playRun(pol, k, acts)); continue; }
      const s0 = newState(c, { seed: k, room: c.ACT_ROOMS - 1, cls });
      const ids = TUERCAS.filter(t => !t.cls || t.cls === cls).map(t => t.id);
      for (let i = 0; i < nt; i++) s0.run.tuercas[ids[(k * 7 + i * 3) % ids.length]] = (s0.run.tuercas[ids[(k * 7 + i * 3) % ids.length]] ?? 0) + 1;
      s0.over = 'clear';
      const s = enter(s0, c, { kind: 'jefe', prize: 'jefe' }, k * 31);
      s.hero.hp = s.hero.hpMax;
      const over = playOn(s, makeBot(pol)), d = s.foes.find(f => f.kind === 'dama');
      rs.push({ log: [], died: over === 'clear' ? null : { act: 0, n: 0, kind: 'jefe' }, s, bossT: s.t / HZ, bossPh: d ? (d.st === 'dead' ? 4 : phaseOf(d)) : 1, bossHp: s.hero.hp / s.hero.hpMax });
    }
    const avg = f => rs.reduce((a, r) => a + f(r), 0) / rs.length;
    const won = rs.filter(r => !r.died), reached = rs.filter(r => r.log.some(l => l.kind === 'jefe') || jefe);
    if (json) { console.log(JSON.stringify({ pol, cls, runs: rs.map(r => ({ log: r.log, died: r.died, bossT: r.bossT, bossPh: r.bossPh, tuercas: r.s.run.tuercas, gambits: r.s.run.gambits })) })); continue; }
    console.log(`clase: ${cls} · ${pol} · ${seeds} ${jefe ? `peleas con la Dama (${nt} Tuercas)` : `runs de ${acts} acto(s)`}`);
    if (!jefe) {
      const deaths = {};
      for (const r of rs) if (r.died) { const k = r.died.kind === 'jefe' ? `jefe ${r.died.act + 1}` : `${r.died.act + 1}-${r.died.n}`; deaths[k] = (deaths[k] ?? 0) + 1; }
      console.log(`  ganadas ${won.length}/${rs.length} · llegan al jefe ${reached.length} · salas promedio ${avg(r => r.log.filter(l => l.over === 'clear').length).toFixed(1)} · mueren en: ${Object.entries(deaths).sort().map(([k, v]) => `${k}×${v}`).join(', ') || '—'}`);
      const kinds = {};
      for (const r of rs) for (const l of r.log) kinds[l.kind] = (kinds[l.kind] ?? 0) + 1;
      console.log(`  salas jugadas: ${Object.entries(kinds).map(([k, v]) => `${k} ${v}`).join(', ')} · enroques usados ${avg(r => r.castles).toFixed(2)} · Tuercas ${avg(r => Object.values(r.s.run.tuercas).reduce((a, b) => a + b, 0)).toFixed(1)} · Gambitos ${avg(r => r.s.run.gambits.length).toFixed(1)}`);
    } else console.log(`  ganadas ${won.length}/${rs.length} · muere ${rs.filter(r => r.died && r.s.over === 'dead').length} · a tiempo ${rs.filter(r => r.died && !r.s.over).length}`);
    const fought = rs.filter(r => r.bossT > 0);
    if (fought.length) console.log(`  la Dama: dura ${(fought.reduce((a, r) => a + r.bossT, 0) / fought.length).toFixed(0)} s · fase alcanzada ${fought.map(r => r.bossPh === 4 ? '✓' : r.bossPh).join(' ')} · vida al final ${(fought.reduce((a, r) => a + r.bossHp, 0) / fought.length * 100).toFixed(0)}%`);
  }
  process.exit(0);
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
