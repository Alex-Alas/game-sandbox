// El Contrincante (GDD §5–§6): gasta el material de la reserva en jugadas cuando la mesa baja del umbral, avisa con
// cruces dónde caen las piezas, fía si vas rápido, lee tu partida (el contra de tu hábito pesa ×3, con tope de 1/3 del
// material), pondera las contras de tu clase y, cuando vas perdiendo, se confía y comete un BLUNDER: la pieza colgada
// o la corona. Es el mismo para las dos clases: lo que cambia es qué lee y qué pondera.
import type { Cfg } from './params.ts';
import { A, HZ, sec, ev, type State, type Kind, type Cls, type Mark } from './state.ts';
import { SPAWN_PTS, W, H } from './arena.ts';
import { AFIJOS, KINDS, spawnFoe } from './foes.ts';
import { active, alive, dist, grounded, note, NAME } from './combat.ts';
import { rnd } from './rng.ts';

// from = desde qué sala (0 = la primera) puede salir; intro = la jugada que presenta una pieza sola. Una pieza que
// todavía no se vio en la run sale primero en su presentación y recién después combinada (§4.5).
export type Jugada = { id: string, name: string, pcs: Kind[], form?: 'flancos', from: number, intro?: boolean };
export const JUGADAS: Jugada[] = [
  { id: 'suelto', name: 'Peón suelto', pcs: ['peon'], from: 0 },
  { id: 'avanzada', name: 'Avanzada', pcs: ['peon', 'peon', 'peon'], from: 0 },
  { id: 'jauria', name: 'Jauría', pcs: ['sabueso', 'sabueso'], from: 0 },
  { id: 'semillero', name: 'Semillero', pcs: ['brote', 'brote', 'peon'], from: 0 },
  { id: 'pinza', name: 'Pinza', pcs: ['sabueso', 'peon', 'peon'], form: 'flancos', from: 0 },
  { id: 'pareja', name: 'Pareja', pcs: ['peon', 'tirador'], from: 1 },
  { id: 'parapeto', name: 'Parapeto', pcs: ['caparazon', 'tirador'], from: 1 },
  { id: 'muralla', name: 'Muralla', pcs: ['caparazon', 'caparazon'], from: 1 },
  { id: 'bateria', name: 'Batería', pcs: ['morterista', 'peon', 'peon'], from: 2 },
  { id: 'yunque', name: 'Yunque', pcs: ['morterista', 'sabueso'], from: 2 },
  { id: 'asedio', name: 'Asedio', pcs: ['morterista', 'tirador', 'peon'], from: 2 },
  // Nivel 2: las contras del Caballo (F2). Sala 4 presenta al Erizo y al Fuego Fatuo; sala 5, al Ancla y las combina;
  // sala 6 las tuerce (de a dos, con piezas que se cubren)
  { id: 'erizo', name: 'Erizo suelto', pcs: ['erizo'], from: 3, intro: true },
  { id: 'fatuo', name: 'Fuego fatuo', pcs: ['fatuo'], from: 3, intro: true },
  { id: 'espinas', name: 'Espinas', pcs: ['erizo', 'peon', 'peon'], from: 3 },
  { id: 'fatuos', name: 'Fuegos fatuos', pcs: ['fatuo', 'fatuo'], from: 3 },
  { id: 'ancla', name: 'Ancla echada', pcs: ['ancla'], from: 4, intro: true },
  { id: 'fondeo', name: 'Fondeo', pcs: ['ancla', 'sabueso', 'peon'], from: 4 },
  { id: 'zarza', name: 'Zarza', pcs: ['erizo', 'erizo'], from: 4 },
  { id: 'fuegocruzado', name: 'Fuego cruzado', pcs: ['fatuo', 'tirador', 'peon'], from: 4 },
  { id: 'grillete', name: 'Grillete', pcs: ['ancla', 'morterista'], from: 5 },
  { id: 'cerco', name: 'Cerco de espinas', pcs: ['erizo', 'caparazon'], from: 5 },
  { id: 'fatuoancla', name: 'Luz mala', pcs: ['ancla', 'fatuo', 'fatuo'], from: 5 },
  // Nivel 2: las contras del Alfil (F2). Sala 4 presenta al Verdugo y al Fintero; sala 5, al Enjambre y los combina;
  // sala 6 los tuerce
  { id: 'verdugo', name: 'Verdugo suelto', pcs: ['verdugo'], from: 3, intro: true },
  { id: 'fintero', name: 'Fintero', pcs: ['fintero'], from: 3, intro: true },
  { id: 'patibulo', name: 'Patíbulo', pcs: ['verdugo', 'peon', 'peon'], from: 3 },
  { id: 'amagos', name: 'Amagos', pcs: ['fintero', 'fintero'], from: 3 },
  { id: 'enjambre', name: 'Enjambre', pcs: ['enjambre', 'enjambre', 'enjambre', 'enjambre'], from: 4, intro: true },
  { id: 'plaga', name: 'Plaga', pcs: ['enjambre', 'enjambre', 'enjambre', 'tirador'], from: 4 },
  { id: 'cadalso', name: 'Cadalso', pcs: ['verdugo', 'fintero'], from: 4 },
  { id: 'finta', name: 'Finta y tiro', pcs: ['fintero', 'tirador', 'peon'], from: 4 },
  { id: 'nube', name: 'Nube', pcs: ['enjambre', 'enjambre', 'enjambre', 'enjambre', 'verdugo'], from: 5 },
  { id: 'juicio', name: 'Juicio', pcs: ['verdugo', 'verdugo'], from: 5 },
  { id: 'emboscada', name: 'Emboscada', pcs: ['fintero', 'fintero', 'sabueso'], form: 'flancos', from: 5 },
  // Nivel 1 (F3), para las dos clases: el Escudero desde la sala 2, el Brasero desde la 3, el Tambor desde la 4 y el
  // Carcelero (el primer MORADO) desde la 5. Cada uno se presenta solo (o con lo que necesita para mostrarse)
  { id: 'escolta', name: 'Escolta', pcs: ['escudero', 'tirador'], from: 1, intro: true },
  { id: 'guardia', name: 'Guardia de honor', pcs: ['escudero', 'morterista'], from: 2 },
  { id: 'brasero', name: 'Brasero', pcs: ['brasero'], from: 2, intro: true },
  { id: 'hoguera', name: 'Hoguera', pcs: ['brasero', 'peon', 'peon'], from: 2 },
  { id: 'humo', name: 'Humo', pcs: ['brasero', 'sabueso', 'tirador'], from: 3 },
  { id: 'marcha', name: 'Marcha', pcs: ['tambor', 'peon', 'peon', 'peon'], from: 3, intro: true },
  { id: 'carga', name: 'Carga', pcs: ['tambor', 'sabueso', 'sabueso'], from: 4 },
  { id: 'carcelero', name: 'Carcelero', pcs: ['carcelero'], from: 4, intro: true },
  { id: 'celda', name: 'Celda', pcs: ['carcelero', 'peon', 'peon'], from: 4 },
  { id: 'redada', name: 'Redada', pcs: ['carcelero', 'escudero', 'tambor'], from: 5 },
];
// Las contras de cada clase (§4.3, DD-26): las de tu clase salen desde su sala y pesan ×1,5; las de la otra salen una
// sala después y pesan ×0,7 (primero las preguntas que te tocan a vos).
export const CONTRAS: Record<Cls, Kind[]> = { alfil: ['verdugo', 'enjambre', 'fintero'], caballo: ['erizo', 'fatuo', 'ancla'] };
export const costOf = (j: Jugada) => j.pcs.reduce((a, k) => a + KINDS[k].mat, 0);
const otherCls = (cls: Cls): Cls => cls === 'alfil' ? 'caballo' : 'alfil';
const theirs = (j: Jugada, cls: Cls) => j.pcs.some(k => CONTRAS[otherCls(cls)].includes(k));
// Desde qué sala puede salir una jugada para esta clase
export const fromOf = (j: Jugada, cls: Cls) => j.from + (theirs(j, cls) ? 1 : 0);

// Material en la mesa: piezas vivas más las que están por caer
export const onTable = (s: State) =>
  s.foes.reduce((a, f) => a + (active(f) || f.st === 'spawn' ? f.mat : 0), 0) + s.marks.reduce((a, m) => a + KINDS[m.kind].mat, 0);

// Dónde cae una pieza: a ~8 m del héroe, nunca a menos de minD ni cerca de su espalda, sin pisar a otra
function spawnPoint(s: State, minD: number, prefer?: [number, number], far = false): [number, number] {
  const p = s.hero;
  let best: [number, number] | null = null, bs = -1e9;
  for (const [x, y] of SPAWN_PTS) {
    const d = dist(x, y, p.x, p.y);
    if (d < minD) continue;
    if (s.foes.some(f => f.st !== 'dead' && dist(f.x, f.y, x, y) < 1.3) || s.marks.some(m => dist(m.x, m.y, x, y) < 1.3)) continue;
    const behind = ((x - p.x) * p.fx + (y - p.y) * p.fy) / d < -0.5 && d < 7;
    let sc = (far ? d : -Math.abs(d - 8)) - (behind ? 6 : 0) + rnd(s) * 3;
    if (prefer) sc -= dist(x, y, prefer[0], prefer[1]) * 1.5;
    if (sc > bs) bs = sc, best = [x, y];
  }
  return best ?? [W / 2, 1.5];
}

// lent = material fiado de la jugada: la reserva paga las primeras piezas y el fiado, las últimas (una pieza puede
// quedar pagada con los dos; cada una guarda cuánto se le prestó)
function place(s: State, c: Cfg, kinds: Kind[], anchors: [number, number][], lent = 0, reward = 0) {
  const fi = kinds.map(() => 0);
  for (let i = kinds.length - 1; i >= 0 && lent > 0; i--) { fi[i] = Math.min(lent, KINDS[kinds[i]].mat); lent -= fi[i]; }
  kinds.forEach((kind, i) => {
    const [x, y] = spawnPoint(s, c.SPAWN_MIN * 0.8, anchors[i % anchors.length]);
    s.marks.push({ x, y, kind, t0: s.t, at: s.t + sec(c.MARK_T) + i * 4, fiado: fi[i], reward });
  });
}

function placeJugada(s: State, c: Cfg, j: Jugada, lent: number) {
  const p = s.hero, d = s.dir;
  let anchors: [number, number][];
  if (j.form === 'flancos') {
    const ox = -p.fy * 7, oy = p.fx * 7;
    anchors = [[p.x + ox, p.y + oy], [p.x - ox, p.y - oy]];
  } else anchors = [spawnPoint(s, c.SPAWN_MIN)];
  const first = d.last === '', n0 = s.marks.length;
  d.move++, d.last = j.id;
  const cost = costOf(j);
  note(s, 'n', '', `${d.move}. ${j.name} (${cost})${lent > 0 ? ` · fiado ${lent}` : ''}`);
  ev(s, 'jugada', { id: j.id, name: j.name, cost });
  place(s, c, j.pcs, anchors, lent);
  // Los élites de la sala (contrajuego, enroque, actos 2+): en la primera jugada y desde la mitad de la reserva, en su
  // pieza más cara
  if (d.elites > 0 && (first || d.bank <= d.bankMax * 0.5)) {
    let best: Mark | null = null;
    for (const m of s.marks.slice(n0)) if (!['brote', 'enjambre', 'colgada'].includes(m.kind) && (!best || KINDS[m.kind].mat > KINDS[best.kind].mat)) best = m;
    if (best) {
      best.elite = s.run.kind === 'enroque' && s.run.elite === -1 ? 'blindado' : AFIJOS[Math.floor(rnd(s) * AFIJOS.length)];
      d.elites--;
    }
  }
}

const seen = (s: State, k: Kind) => (s.stats.seen[k] ?? 0) > 0 || s.marks.some(m => m.kind === k);
// Las piezas que tienen presentación (una jugada intro de esa pieza sola)
const INTRO = new Set<Kind>(JUGADAS.filter(j => j.intro).map(j => j.pcs[0]));
export function choose(s: State, budget: number): Jugada | null {
  const d = s.dir, here = new Set<Kind>([...s.foes.filter(active).map(f => f.kind), ...s.marks.map(m => m.kind)]);
  const cls = s.hero.cls;
  // Una pieza con presentación que todavía no se vio sale primero sola: las mixtas que la traen esperan (§4.5)
  const opts = JUGADAS.filter(j => fromOf(j, cls) <= d.room && costOf(j) <= budget && (j.intro || !j.pcs.some(k => INTRO.has(k) && !seen(s, k))));
  if (!opts.length) return null;
  const w = opts.map(j => {
    let v = 1;
    for (const k of new Set(j.pcs)) if (!here.has(k)) v += 1;
    if (j.pcs.some(k => !seen(s, k))) v *= j.intro ? 40 : 0.01; // primero sola, después combinada (las sin presentación, casi nunca)
    else if (j.intro) v *= 0.15; // ya presentada: casi no se repite sola
    if (j.id === d.last) v *= 0.3;
    v *= 0.5 + costOf(j) / budget;
    if (j.pcs.some(k => CONTRAS[cls].includes(k))) v *= 1.5;
    else if (theirs(j, cls)) v *= 0.7;
    if (d.counter && j.pcs.includes(d.counter)) {
      const m = j.pcs.filter(k => k === d.counter).length * KINDS[d.counter].mat;
      if (d.counterSpent + m <= d.bankMax / 3) v *= 3;
    }
    return v;
  });
  let r = rnd(s) * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < opts.length; i++) if ((r -= w[i]) <= 0) return opts[i];
  return opts[opts.length - 1];
}

// La lectura: el hábito más marcado de la run y las piezas que lo castigan, en orden de preferencia (§5.1). El
// Contrincante juega la primera que ya puede sacar en la sala.
export function reading(s: State): [Kind[], string] {
  const st = s.stats;
  if (st.frames < 10 * HZ) return [[], ''];
  const by = st.dmgBy, tot = Object.values(by).reduce((a, b) => a + b, 0) || 1, f = st.frames, mins = f / HZ / 60;
  const share = (...ks: string[]) => ks.reduce((a, k) => a + (by[k] ?? 0), 0) / tot;
  if (s.hero.cls === 'caballo') {
    if (tot > 150 && share('zarpazo') > 0.65) return [['erizo', 'caparazon'], 'todo lo resolvés con el ZARPAZO'];
    if (st.jumps > 12 && st.jumps / mins > 22) return [['ancla'], 'vivís en el aire'];
    if (st.jumps > 10 && st.loose / st.jumps > 0.6) return [['fatuo'], 'saltás sin leer'];
    if (tot > 150 && share('desgarro', 'lanzamiento') > 0.5) return [['erizo'], 'todo lo agarrás'];
    if (st.cuts > 10 && st.cuts / Math.max(1, st.jumps) > 0.5) return [['verdugo'], 'todo lo cortás desde arriba'];
  } else {
    if (tot > 150 && share('golpe') > 0.65) return [['erizo', 'caparazon'], 'abusás del GOLPE'];
    if (tot > 150 && share('contra', 'clavada', 'desvio', 'diagonal', 'reflejo') > 0.6) return [['verdugo', 'enjambre', 'morterista'], 'todo lo resolvés con la GUARDIA'];
    if (st.lags > 8 && st.lags / mins > 6) return [['fintero'], 'soltás la GUARDIA antes de tiempo'];
    if (st.bt > 0.3 * f) return [['morterista', 'enjambre'], 'vivís en tiempo lento'];
    if (st.shoves > 8 && st.shoves / mins > 6 && st.interrupts < st.shoves / 3) return [['fintero'], 'despejás a ciegas'];
    if (st.swings > 30 && st.whiffs / st.swings > 0.35) return [['fatuo'], 'perseguís y pegás al aire'];
  }
  if (st.still / f > 0.35) return [['morterista'], 'te quedás quieto'];
  if (st.flee / f > 0.2) return [['sabueso'], 'huís en círculos'];
  if (st.straight / f > 0.3) return [['tirador'], 'corrés en línea recta'];
  if (st.windows >= 2) return [['caparazon'], 'dejás pasar las ventanas'];
  if (st.blooms >= 1) return [['brote'], 'ignorás a los Brotes'];
  return [[], ''];
}
// La primera pieza de la lectura que el Contrincante ya puede jugar en esta sala
export const counterOf = (s: State, ks: Kind[]): Kind | '' =>
  ks.find(k => JUGADAS.some(j => fromOf(j, s.hero.cls) <= s.dir.room && j.pcs.includes(k))) ?? '';

// El ritmo: material que cayó por segundo en los últimos 20 s, y si vas rápido (te fía)
function pace(s: State, c: Cfg): [number, boolean] {
  const t = s.t, secs = t / HZ, win = Math.min(20, secs);
  const rate = s.dir.killLog.reduce((a, [kt, m]) => a + (t - kt < 20 * HZ ? m : 0), 0) / Math.max(1, win);
  return [rate, secs > 8 && rate > c.PACE * 1.25];
}

// Evaluación de la sala en «peones» (como la barra de los motores de ajedrez); positiva = vas ganando
export function evaluate(s: State, c: Cfg): number {
  const p = s.hero, d = s.dir, t = s.t;
  const press = Math.min(1.5, onTable(s) / Math.max(1, d.table));
  const secs = t / HZ, [rate, fast] = pace(s, c);
  const rel = secs < 8 ? 0 : Math.max(-1, Math.min(1, (rate - c.PACE) / c.PACE));
  const recent = d.dmgLog.reduce((a, [dt, v]) => a + (t - dt < 10 * HZ ? v : 0), 0) / p.hpMax;
  d.fast = fast;
  // El impulso de cada clase: la Calma del Alfil (llena es el JAQUE); la carga y el FRENESÍ del Caballo
  const mo = p.cls === 'caballo' ? 0.6 * p.frenzy + (t < p.frenzyT ? 1.2 : 0) : 0.8 * p.calma;
  return 6 * (p.hp / p.hpMax - 0.6) + 2.5 * (0.6 - press) + 1.5 * rel - 4 * recent + mo;
}

function blunder(s: State, c: Cfg, deficit: number) {
  const p = s.hero, d = s.dir, t = s.t;
  const reward = Math.min(0.5, c.REWARD_HEAL + c.REWARD_K * deficit);
  s.stats.blunders++;
  const escort = Math.min(4, 1 + Math.floor(deficit / 1.5));
  const take = (n: number) => { const m = Math.min(n, Math.max(0, d.bank)); d.bank -= m; };
  if (rnd(s) < 0.5) {
    const at = spawnPoint(s, 9, undefined, true);
    s.marks.push({ x: at[0], y: at[1], kind: 'colgada', t0: t, at: t + sec(0.8), fiado: 0, reward });
    const kinds: Kind[] = Array(escort).fill('peon');
    if (deficit >= 4) kinds.push('caparazon');
    take(kinds.reduce((a, k) => a + KINDS[k].mat, 0));
    place(s, c, kinds, [at]);
    d.blunder = { kind: 'colgada', id: -1, until: t + sec(0.8 + c.HANG_T), reward };
    note(s, 'n', '??', 'BLUNDER: dejó una pieza colgada', p.cls === 'caballo' ? 'Capturala antes de que se escape (el DESGARRO la atrapa de una): cura y carga medio FRENESÍ.' : 'Capturala antes de que se escape: cura y llena media Calma.');
  } else {
    const a = spawnPoint(s, 8, undefined, true);
    // La casilla de promoción: del otro lado de la sala, lo más lejos posible de la corona
    let b: [number, number] = [W - a[0], H - a[1]], bd = 0;
    for (const [x, y] of SPAWN_PTS) { const v = dist(x, y, a[0], a[1]); if (v > bd && dist(x, y, W - a[0], H - a[1]) < 4) bd = v, b = [x, y]; }
    s.crown = { x: a[0], y: a[1], tx: b[0], ty: b[1], carried: false, t0: t, until: t + sec(c.CROWN_T), reward: Math.min(0.55, reward + 0.05) };
    const kinds: Kind[] = Array(Math.min(3, escort)).fill('peon');
    take(kinds.length);
    place(s, c, kinds, [b]);
    d.blunder = { kind: 'corona', id: 0, until: s.crown.until, reward };
    note(s, 'n', '??', 'BLUNDER: dejó caer la corona', p.cls === 'caballo' ? 'Llevala a la casilla de promoción. Con la corona no hay ZARPAZO ni DESGARRO: el SALTO sí (de presa en presa).' : 'Llevala a la casilla de promoción. Con la corona no hay GOLPE ni JAQUE: GUARDIA y DESPEJE sí.');
  }
  ev(s, 'blunder', { kind: d.blunder.kind, x: p.x, y: p.y });
}

function promotion(s: State, c: Cfg) {
  const p = s.hero, d = s.dir, cr = s.crown!, t = s.t;
  const heal = Math.round(p.hpMax * cr.reward), cut = Math.round(d.bank * 0.35);
  p.hp = Math.min(p.hpMax, p.hp + heal), d.bank -= cut, p.carry = false;
  for (const f of s.foes) {
    if (!grounded(f) || f.kind === 'colgada' || dist(f.x, f.y, p.x, p.y) > 7) continue;
    f.st = 'roto', f.stT = t, f.rotoT = t + sec(c.ROTO_T * 1.2), f.hitDone = true;
  }
  s.crown = null, d.blunder = null, d.blunderCd = t + sec(c.BLUNDER_CD);
  s.stats.promos++;
  ev(s, 'promo', { x: p.x, y: p.y, heal, cut });
  ev(s, 'slow', { d: 0.4 });
  note(s, 'b', '!!', `¡PROMOCIÓN! +${heal} de vida; el Contrincante pierde ${cut} de material`);
}

export function stepDirector(s: State, c: Cfg) {
  const d = s.dir, p = s.hero, t = s.t;
  // Las cruces se vuelven piezas
  // El jefe entra al empezar su sala, del otro lado
  if (t === 0 && s.run.kind === 'jefe') {
    const [x, y] = spawnPoint(s, 9, undefined, true);
    s.marks.push({ x, y, kind: 'dama', t0: t, at: t + sec(1.6), fiado: 0, reward: 0 });
    note(s, 'n', '', 'La Dama de las Criptas toma examen del acto');
    ev(s, 'jugada', { id: 'dama', name: 'La Dama de las Criptas', cost: 0 });
  }
  s.marks = s.marks.filter(m => {
    if (t < m.at) return true;
    const f = spawnFoe(s, c, m.kind, m.x, m.y, m.fiado, m.reward, m.elite ?? '');
    if (m.kind === 'colgada' && d.blunder?.kind === 'colgada') d.blunder.id = f.id;
    if (m.elite && s.run.kind === 'enroque' && s.run.elite === -1 && !s.run.enroque) {
      s.run.elite = f.id;
      ev(s, 'enroqueElite', { id: f.id, x: f.x, y: f.y });
      note(s, 'n', '', `Un ${NAME[f.kind]} élite guarda la ficha de ENROQUE`);
    }
    return false;
  });
  // La corona
  const cr = s.crown;
  if (cr) {
    if (t >= cr.until) {
      p.carry = false, s.crown = null, d.blunder = null, d.blunderCd = t + sec(c.BLUNDER_CD);
      ev(s, 'crownLost', { x: cr.x, y: cr.y });
      note(s, 'b', '?', 'La corona se perdió', 'Cuando el Contrincante se confía, la corona dura poco: andá a buscarla en cuanto cae.');
    } else if (!cr.carried) {
      if (dist(cr.x, cr.y, p.x, p.y) < 0.9 && p.act !== A.HURT && !s.over) { cr.carried = true, p.carry = true; ev(s, 'crownPick', { x: p.x, y: p.y }); }
    } else {
      cr.x = p.x, cr.y = p.y;
      if (dist(p.x, p.y, cr.tx, cr.ty) < 1.3) promotion(s, c);
    }
  }
  // Registro del ritmo y del daño reciente
  if (t % 15 === 0) {
    d.killLog = d.killLog.filter(([kt]) => t - kt < 20 * HZ);
    d.dmgLog = d.dmgLog.filter(([dt]) => t - dt < 10 * HZ);
    const e = evaluate(s, c);
    d.eval = Math.max(-9.9, Math.min(9.9, d.eval + (e - d.eval) * 0.35));
    d.behindT = d.eval <= c.BEHIND_E ? d.behindT + 15 : 0;
    // ¿Se confía?
    if (!d.blunder && !s.over && t >= d.blunderCd && d.behindT >= sec(c.BEHIND_T) && t >= d.rollT) {
      d.rollT = t + sec(4);
      const deficit = Math.max(0, -d.eval);
      if (rnd(s) < Math.min(0.85, c.BLUNDER_P + 0.1 * (deficit + c.BEHIND_E))) blunder(s, c, deficit);
    }
  }
  if (s.over) return;
  // Reponer (con el ritmo de este cuadro: la última baja puede ser la que lo vuelve rápido)
  d.fast = pace(s, c)[1];
  const table = onTable(s);
  if (t >= d.nextRefill && table <= c.REFILL_AT * (d.fast ? 1.25 : 1) * d.table) {
    const lend = d.fast ? d.fiadoMax - d.fiado : 0, avail = d.bank + lend;
    const budget = Math.min(d.table - table, avail);
    if (budget >= 1) {
      const [ks, txt] = reading(s), k = counterOf(s, ks);
      if (k !== d.counter) {
        d.counter = k, d.reading = txt;
        if (k) { note(s, 'n', '', `Lectura: ${txt} → ${NAME[k]}`); ev(s, 'reading', { txt, kind: k }); }
      }
      const j = choose(s, budget) ?? (table === 0 ? JUGADAS[0] : null);
      if (j) {
        const cost = costOf(j), fromBank = Math.min(cost, Math.max(0, d.bank)), fi = cost - fromBank;
        if (fi > 0 && d.fiado === 0) note(s, 'n', '', 'El Contrincante te fía: lo fiado paga el doble');
        d.bank -= fromBank, d.fiado += fi;
        if (d.counter && j.pcs.includes(d.counter)) d.counterSpent += j.pcs.filter(x => x === d.counter).length * KINDS[d.counter].mat;
        placeJugada(s, c, j, fi);
        d.nextRefill = t + sec(c.REFILL_GAP);
      }
    }
  }
  // ¿Sala limpia?
  if (d.bank <= 0 && onTable(s) === 0 && !s.marks.length && !d.blunder && !s.foes.some(alive)) {
    s.over = 'clear', s.overT = t, s.stats.rooms++;
    ev(s, 'clear', {});
    note(s, 'n', '', 'Sala limpia');
  }
}
