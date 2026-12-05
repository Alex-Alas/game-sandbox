// El Alfil (GDD §3.1, rediseño DD-28 a DD-34): lento a propósito; la pelea viene a él y él la desarma de a una pieza.
// GOLPE: combo de 3 que se fija solo en una pieza (la fijada, LOCK_R) y apenas se acerca; sobre lo ROTO es el DERRIBO.
// GUARDIA: sostenida bloquea de frente y, con Calma, pone el mundo en tiempo lento (gasta Calma); soltarla abre la
// ventana del parry (360°, PARRY_WIN). Un parry cuerpo a cuerpo abre la elección de la contra con el mundo casi
// quieto: CLAVADA (GOLPE), DESVÍO (GUARDIA: la pieza sale despedida contra otra) o DIAGONAL (DESPEJE: se desliza a su
// espalda cortando); si no se elige, una contra floja. DESPEJE: barrido de 360° que aparta, corta los avisos y rompe
// los tiros (recarga larga). JAQUE: con la Calma llena salta de pieza en pieza y las deja ROTAS.
// Los aprietes se recuerdan BUF cuadros (búfer) y se ejecutan en cuanto se puede.
import type { Cfg } from './params.ts';
import { A, BTNS, HZ, ev, sec, type State, type Input, type Btn, type Foe } from './state.ts';
import { pushOut, segClear, onFloor } from './arena.ts';
import { MASS, active, addCalma, anchorAt, breakFoe, dist, finish, grounded, hitFoe, note, NAME, qteF } from './combat.ts';
import { heavy, isFeint, fool, KINDS } from './foes.ts';
import { stepCaballo } from './caballo.ts';

const BUF = 8;
// Combo del GOLPE: arranque, activo, total, desde cuándo encadena, multiplicadores
const CB = [
  { st: 5, ac: 4, tot: 18, ch: 10, dm: 1, pm: 1 },
  { st: 5, ac: 4, tot: 18, ch: 10, dm: 1, pm: 1 },
  { st: 8, ac: 5, tot: 26, ch: 99, dm: 1.8, pm: 2 },
];
export const COMBO = CB;
const HURT_F = 14, TAKE_DASH = 8, TAKE_F = 20;
export const COUNTER_F = 14; // la contra elegida (CLAVADA, DESVÍO) o la de sin elegir
export const DIAG_F = 9, DIAG_REC = 8; // la DIAGONAL: el deslizamiento y lo que queda después
export const SHOVE_ST = 7, SHOVE_F = 22; // el DESPEJE: arranque (pega en ese cuadro) y total
export const ULT_STEP = 9, ULT_END = 16; // el JAQUE: cuadros por pieza (pega en el 6.º) y el cierre
const ULT_HIT = ULT_STEP - 3;
export { qteF };

export const norm = (x: number, y: number): [number, number] => { const l = Math.hypot(x, y); return l > 1e-6 ? [x / l, y / l] : [0, 0]; };

// La pieza que derribaría el GOLPE ahora (la ROTA más cercana a TAKE_RANGE)
export function takeTarget(s: State, c: Cfg): Foe | null {
  const p = s.hero;
  if (p.cls !== 'alfil') return null;
  let best: Foe | null = null, bd = 1e9;
  for (const f of s.foes) {
    if (!grounded(f) || f.st !== 'roto') continue;
    const d = dist(p.x, p.y, f.x, f.y) - f.r;
    if (d <= c.TAKE_RANGE && d < bd) bd = d, best = f;
  }
  return best;
}

// La pieza fijada: la más cercana a LOCK_R, torcida hacia donde apuntás o caminás (dx, dy; cero = sin dirección). La
// de antes pesa un poco menos (no salta de una a otra por centímetros).
export function lockTarget(s: State, c: Cfg, dx = 0, dy = 0): Foe | null {
  const p = s.hero, aim = dx * dx + dy * dy > 1e-4;
  let best: Foe | null = null, bd = 1e9;
  for (const f of s.foes) {
    if (!grounded(f)) continue;
    const ex = f.x - p.x, ey = f.y - p.y, d = Math.hypot(ex, ey);
    if (d - f.r > c.LOCK_R) continue;
    let sc = d;
    if (aim && d > 1e-6) sc *= 1.6 - 0.6 * (ex * dx + ey * dy) / d;
    if (f.id === p.lock) sc *= 0.8;
    if (f.kind === 'brote') sc *= 0.7; // el Brote primero (DD-35): florecido es mucho peor
    if (sc < bd) bd = sc, best = f;
  }
  return best;
}
// Hacia dónde pide la entrada: la mira, si no el stick; cero si ninguno
function wantOf(inp: Input): [number, number] {
  if (inp.ax * inp.ax + inp.ay * inp.ay > 1e-4) return norm(inp.ax, inp.ay);
  if (inp.mx * inp.mx + inp.my * inp.my > 0.04) return norm(inp.mx, inp.my);
  return [0, 0];
}

// El ZARPAZO del Caballo se tuerce hacia la pieza más cercana en la dirección pedida (imán suave)
export function autoAim(s: State, c: Cfg, dx: number, dy: number): [number, number] {
  const p = s.hero;
  let best: Foe | null = null, bd = 1e9;
  for (const f of s.foes) {
    if (!grounded(f)) continue;
    const ex = f.x - p.x, ey = f.y - p.y, d = Math.hypot(ex, ey);
    if (d > c.AUTO_AIM + f.r || d < 1e-6) continue;
    const cos = (ex * dx + ey * dy) / d;
    if (cos < 0.5) continue;
    const score = d * (2 - cos);
    if (score < bd) bd = score, best = f;
  }
  return best ? norm(best.x - p.x, best.y - p.y) : [dx, dy];
}

export function aimOf(p: State['hero'], inp: Input): [number, number] {
  if (inp.ax * inp.ax + inp.ay * inp.ay > 1e-4) return norm(inp.ax, inp.ay);
  if (inp.mx * inp.mx + inp.my * inp.my > 0.04) return norm(inp.mx, inp.my);
  return [p.fx, p.fy];
}

// Las piezas del JAQUE: desde el Alfil, la más cercana a JAQUE_R, y desde ella la siguiente, hasta JAQUE_N
export function jaqueTargets(s: State, c: Cfg): Foe[] {
  const p = s.hero, out: Foe[] = [];
  let x = p.x, y = p.y;
  while (out.length < c.JAQUE_N) {
    let best: Foe | null = null, bd = c.JAQUE_R;
    for (const f of s.foes) {
      if (!grounded(f) || out.includes(f)) continue;
      const d = dist(x, y, f.x, f.y) - f.r;
      if (d < bd) bd = d, best = f;
    }
    if (!best) break;
    out.push(best), x = best.x, y = best.y;
  }
  return out;
}
// (con el Gambito Fianchetto, con media Calma)
export const jaqueReady = (s: State) => s.hero.cls === 'alfil' && s.hero.calma >= (s.run.gambits.includes('fianchetto') ? 0.5 : 1) - 1e-6;
// Con el Voto de silencio el GOLPE solo derriba
export const muted = (s: State, c: Cfg) => s.run.gambits.includes('voto') && !takeTarget(s, c);

function canStart(s: State, c: Cfg, k: Btn): boolean {
  const p = s.hero, el = s.t - p.actT, cb = CB[p.combo];
  const free = p.act === A.NONE, afterSwing = p.act === A.ATK && el >= cb.st + cb.ac;
  const afterCounter = (p.act === A.COUNTER && el >= COUNTER_F - 4) || (p.act === A.DIAG && el >= DIAG_F);
  switch (k) {
    case 'atk': return !p.carry && !muted(s, c) && (free || afterCounter || (p.act === A.ATK && el >= cb.ch && p.combo < 2));
    case 'guard': return s.t >= p.guardLag && (free || afterSwing || afterCounter);
    case 'dodge': return s.t >= p.dodgeCd && (free || afterSwing || afterCounter || p.act === A.GUARD || p.act === A.PARRY);
    case 'take': return !p.carry && jaqueReady(s) && (free || afterSwing || afterCounter || p.act === A.GUARD || p.act === A.PARRY) && jaqueTargets(s, c).length > 0;
  }
}

function start(s: State, c: Cfg, k: Btn, inp: Input) {
  const p = s.hero, t = s.t;
  if (p.act === A.PARRY && !p.parried) p.guardLag = t + sec(c.PARRY_LAG); // se cortó la ventana sin parar nada
  switch (k) {
    case 'atk': {
      const tg = takeTarget(s, c);
      if (tg) { // el GOLPE sobre lo ROTO es el DERRIBO
        p.act = A.TAKE, p.actT = t, p.take = tg.id, p.sx = p.x, p.sy = p.y;
        [p.dx, p.dy] = norm(tg.x - p.x, tg.y - p.y);
        p.fx = p.dx, p.fy = p.dy, p.invT = Math.max(p.invT, t + TAKE_F + 6);
        ev(s, 'takeStart', { x: p.x, y: p.y, id: tg.id });
        break;
      }
      p.combo = p.act === A.ATK ? p.combo + 1 : 0;
      p.act = A.ATK, p.actT = t, p.swing = ++s.swingId, p.hitAny = false, p.lunge = 0;
      const f = s.foes.find(o => o.id === p.lock && grounded(o)) ?? lockTarget(s, c, ...wantOf(inp));
      if (f) { // se fija: lo mira y se acerca lo justo (no más que LUNGE_MAX)
        [p.dx, p.dy] = norm(f.x - p.x, f.y - p.y);
        p.lunge = Math.max(0, Math.min(c.LUNGE_MAX, dist(p.x, p.y, f.x, f.y) - f.r - p.r - 0.6));
      } else [p.dx, p.dy] = aimOf(p, inp);
      p.fx = p.dx, p.fy = p.dy;
      s.stats.swings++;
      ev(s, 'swing', { combo: p.combo, x: p.x, y: p.y, dx: p.dx, dy: p.dy });
      break;
    }
    case 'guard': {
      p.act = A.GUARD, p.actT = t, p.parried = false;
      const [wx, wy] = wantOf(inp), f = s.foes.find(o => o.id === p.lock);
      if (wx || wy) p.fx = wx, p.fy = wy;
      else if (f) [p.fx, p.fy] = norm(f.x - p.x, f.y - p.y);
      ev(s, 'guard', { x: p.x, y: p.y });
      break;
    }
    case 'dodge': // DESPEJE
      p.act = A.SHOVE, p.actT = t, p.dodgeCd = t + sec(c.DESPEJE_CD), p.shoveT = t, p.vx = p.vy = 0;
      s.stats.shoves++;
      ev(s, 'shoveStart', { x: p.x, y: p.y });
      break;
    case 'take': { // JAQUE
      const fs = jaqueTargets(s, c), n = fs.length;
      p.act = A.ULT, p.actT = t, p.ult = fs.map(f => f.id), p.calma = 0, p.sx = p.x, p.sy = p.y, p.vx = p.vy = 0;
      p.invT = Math.max(p.invT, t + n * ULT_STEP + ULT_END + 6);
      for (const f of fs) f.stopT = Math.max(f.stopT, t + n * ULT_STEP + 2), f.vx = f.vy = 0; // el tablero se congela
      s.stats.jaques++;
      ev(s, 'jaque', { x: p.x, y: p.y, ids: p.ult, pts: fs.map(f => [f.x, f.y]) });
      note(s, 'b', '!!', `¡JAQUE! (${n} ${n === 1 ? 'pieza' : 'piezas'})`);
      break;
    }
  }
}

// El derribo llega: lo roto muere; si no llegó a romperse (o se recuperó en el camino), queda roto
function execute(s: State, c: Cfg) {
  const p = s.hero, f = s.foes.find(e => e.id === p.take);
  if (!f || !active(f)) return;
  const roto = f.st === 'roto';
  s.stats.takes++;
  if (roto) finish(s, c, f, 'derribo');
  else if (!hitFoe(s, c, f, 30, 999, 'derribo', p.dx * 3, p.dy * 3, 10) && f.st !== 'roto' && f.kind !== 'colgada') breakFoe(s, c, f);
  const chain = s.t - p.lastTakeT < sec(3);
  p.lastTakeT = s.t, p.stopT = s.t + 6;
  ev(s, 'takedown', { x: f.x, y: f.y, chain });
  ev(s, 'slow', { d: 0.15 });
  note(s, 'b', chain ? '!!' : '!', `${chain ? 'Cadena: ' : ''}DERRIBO (${NAME[f.kind]})`);
  if (roto) addCalma(s, c, c.CALMA_TAKE);
}

// Las contras (después de un parry cuerpo a cuerpo). El Caparazón queda abierto con cualquiera.
function counted(s: State, c: Cfg, f: Foe, kind: string) {
  const p = s.hero;
  p.cnt = kind, p.qte = -1;
  s.stats.qte[kind] = (s.stats.qte[kind] ?? 0) + 1;
  if (kind !== 'contra') addCalma(s, c, c.CALMA_COUNTER);
  if (f.kind === 'caparazon' && f.st !== 'roto') f.st = 'open', f.stT = s.t + Math.round(0.3 * sec(c.OPEN_T)), f.openDmg = 0;
}
function faceTo(s: State, x: number, y: number) {
  const p = s.hero;
  [p.dx, p.dy] = norm(x - p.x, y - p.y);
  p.fx = p.dx, p.fy = p.dy;
}
// CLAVADA (o la contra de sin elegir, más floja)
function clavada(s: State, c: Cfg, f: Foe, strong: boolean) {
  const p = s.hero, t = s.t;
  faceTo(s, f.x, f.y);
  p.act = A.COUNTER, p.actT = t, p.invT = Math.max(p.invT, t + COUNTER_F);
  const kind = strong ? 'clavada' : 'contra';
  counted(s, c, f, kind);
  ev(s, 'counter', { kind, x: f.x, y: f.y, id: f.id, dx: p.dx, dy: p.dy });
  const killed = strong
    ? hitFoe(s, c, f, c.CLAVADA_DMG, c.CLAVADA_POST, 'clavada', p.dx * 6, p.dy * 6, 10)
    : hitFoe(s, c, f, c.COUNTER_DMG, c.COUNTER_POST, 'contra', p.dx * 4, p.dy * 4, 6);
  if (!killed && f.st !== 'roto' && f.st !== 'open') f.st = 'rec', f.stT = t;
  if (strong) note(s, 'b', '!', `CLAVADA (${NAME[f.kind]})`);
}
// DESVÍO: lo liviano sale despedido contra la pieza más cercana (o hacia afuera); lo pesado se tambalea y pierde postura
function desvio(s: State, c: Cfg, f: Foe) {
  const p = s.hero, t = s.t;
  let o: Foe | null = null, od = c.DESVIO_R;
  for (const e of s.foes) {
    if (e === f || !grounded(e)) continue;
    const d = dist(e.x, e.y, f.x, f.y);
    if (d < od && segClear(f.x, f.y, e.x, e.y, 0.1)) od = d, o = e;
  }
  const [ux, uy] = o ? norm(o.x - f.x, o.y - f.y) : norm(f.x - p.x, f.y - p.y);
  faceTo(s, f.x, f.y);
  p.act = A.COUNTER, p.actT = t, p.invT = Math.max(p.invT, t + COUNTER_F);
  counted(s, c, f, 'desvio');
  ev(s, 'counter', { kind: 'desvio', x: f.x, y: f.y, id: f.id, dx: ux, dy: uy, to: o?.id ?? -1 });
  if (!heavy(f) && f.kind !== 'brote') {
    f.st = 'thrown', f.stT = t, f.stopT = 0, f.hitDone = true, f.vx = ux * c.DESVIO_V, f.vy = uy * c.DESVIO_V;
    note(s, 'b', '!', o ? `DESVÍO: ${NAME[f.kind]} contra ${NAME[o.kind]}` : `DESVÍO (${NAME[f.kind]})`);
  } else {
    f.post -= c.DESVIO_POST, f.vx += ux * 6 / MASS[f.kind], f.vy += uy * 6 / MASS[f.kind], f.stopT = t + 8;
    ev(s, 'hit', { id: f.id, x: f.x, y: f.y, dmg: 0, src: 'desvio', armor: false });
    if (f.post <= 0 && f.st !== 'roto') breakFoe(s, c, f);
    else if (f.st !== 'open') f.st = 'rec', f.stT = t;
    note(s, 'b', '!', `DESVÍO (${NAME[f.kind]} se tambalea)`);
  }
}
// DIAGONAL: a 45° del ataque, por al lado de la pieza, hasta pasarla por DIAG_D (queda a su espalda, de costado); el
// lado lo elige el stick (o el más libre)
function diagonal(s: State, c: Cfg, f: Foe, inp: Input) {
  const p = s.hero, t = s.t, [ux, uy] = norm(f.x - p.x, f.y - p.y), [wx, wy] = wantOf(inp);
  const L = (dist(p.x, p.y, f.x, f.y) + c.DIAG_D) * Math.SQRT2;
  let best: [number, number] = [p.x, p.y], bv = -1e9;
  for (const sg of [1, -1]) {
    const k = Math.SQRT1_2, vx = ux * k - uy * k * sg, vy = uy * k + ux * k * sg;
    const ex = p.x + vx * L, ey = p.y + vy * L;
    let v = 0;
    if (wx || wy) v += 2 * (vx * wx + vy * wy);
    if (!onFloor(ex, ey, p.r + 0.1)) v -= 4;
    if (!segClear(p.x, p.y, ex, ey, p.r)) v -= 3;
    for (const o of s.foes) if (o !== f && grounded(o) && dist(o.x, o.y, ex, ey) < o.r + p.r + 0.6) v -= 1;
    if (v > bv) bv = v, best = [ex, ey];
  }
  counted(s, c, f, 'diagonal');
  p.act = A.DIAG, p.actT = t, p.sx = p.x, p.sy = p.y, p.jx = best[0], p.jy = best[1], p.qte = f.id;
  [p.dx, p.dy] = norm(best[0] - p.x, best[1] - p.y);
  p.invT = Math.max(p.invT, t + DIAG_F + DIAG_REC);
  f.stopT = Math.max(f.stopT, t + DIAG_F + 1);
  ev(s, 'diag', { x0: p.x, y0: p.y, x1: best[0], y1: best[1], id: f.id });
}
// Llega la DIAGONAL: corta a la pieza por la espalda y a las que cruzó en el camino
function diagonalCut(s: State, c: Cfg) {
  const p = s.hero, f = s.foes.find(o => o.id === p.qte);
  p.qte = -1;
  const ax = p.sx, ay = p.sy, bx = p.x, by = p.y, lx = bx - ax, ly = by - ay, l2 = lx * lx + ly * ly || 1;
  let n = 0;
  for (const o of s.foes) {
    if (!grounded(o) || o === f) continue;
    const u = Math.max(0, Math.min(1, ((o.x - ax) * lx + (o.y - ay) * ly) / l2));
    if (dist(o.x, o.y, ax + lx * u, ay + ly * u) > o.r + p.r + 0.3) continue;
    hitFoe(s, c, o, c.DIAG_DMG * 0.6, c.DIAG_POST * 0.6, 'diagonal', p.dx * 3, p.dy * 3, 6), n++;
  }
  if (f && active(f) && f.st !== 'thrown') {
    faceTo(s, f.x, f.y);
    const killed = hitFoe(s, c, f, c.DIAG_DMG, c.DIAG_POST, 'diagonal', -p.dx * 3, -p.dy * 3, 8);
    if (!killed && f.st !== 'roto' && f.st !== 'open') f.st = 'rec', f.stT = s.t;
    ev(s, 'diagCut', { x: f.x, y: f.y, id: f.id, n });
  }
  note(s, 'b', '!', `DIAGONAL${f ? ` (${NAME[f.kind]})` : ''}${n ? ` cortando ${n} más` : ''}`);
}
// Un salto del JAQUE llega: lo ROTO cae (y la pieza colgada, capturada); lo demás queda ROTO
function jaqueHit(s: State, c: Cfg, f: Foe, i: number) {
  const p = s.hero;
  ev(s, 'jaqueHit', { x: f.x, y: f.y, id: f.id, i, last: i === p.ult.length - 1 });
  if (f.st === 'roto' || f.kind === 'colgada') { // lo ROTO cae, y la pieza colgada queda capturada
    finish(s, c, f, 'jaque');
    return;
  }
  // con postura 999 queda ROTA; el Caparazón cerrado no pierde postura: se lo rompe igual
  if (!hitFoe(s, c, f, c.JAQUE_DMG, 999, 'jaque', p.dx * 4, p.dy * 4, 6) && active(f) && (f.st as string) !== 'roto') breakFoe(s, c, f);
}

// El DESPEJE pega: aparta todo lo que está cerca (÷ masa), corta los avisos (salvo el amago del Fintero, que lo
// esquiva: te lo comiste) y rompe los tiros
function shove(s: State, c: Cfg) {
  const p = s.hero, t = s.t, R = c.DESPEJE_R;
  let n = 0, cut = 0;
  for (const f of s.foes) {
    if (!grounded(f) || f.kind === 'brote') continue;
    const d = dist(f.x, f.y, p.x, p.y);
    if (d > R + f.r) continue;
    if (isFeint(f)) { fool(s, f, 'despeje'); continue; }
    const [ux, uy] = d > 1e-6 ? norm(f.x - p.x, f.y - p.y) : [p.fx, p.fy];
    const winding = f.st === 'wind' || (f.st === 'act' && (!!KINDS[f.kind].lunge || (f.kind === 'dama' && (f.wn === 1 || f.wn === 2))));
    hitFoe(s, c, f, 0, c.DESPEJE_POST, 'despeje', ux * c.DESPEJE_V, uy * c.DESPEJE_V, 10);
    if (!active(f)) continue;
    n++;
    if (winding && f.st !== 'roto') { // le cortó el aviso: queda tambaleando
      f.st = 'rec', f.stT = t, f.hitDone = true, f.wn = 0, cut++;
      ev(s, 'interrupt', { id: f.id, x: f.x, y: f.y });
    }
  }
  let bolts = 0;
  s.bolts = s.bolts.filter(b => {
    if (b.refl || dist(b.x, b.y, p.x, p.y) > R + 0.3) return true;
    ev(s, 'fizz', { x: b.x, y: b.y }), bolts++;
    return false;
  });
  s.stats.interrupts += cut;
  ev(s, 'shove', { x: p.x, y: p.y, r: R, n, cut });
  if (cut) note(s, 'b', '!', `DESPEJE: ${cut === 1 ? 'cortaste un aviso' : `cortaste ${cut} avisos`}`);
  void bolts;
}

export function stepHero(s: State, c: Cfg, inp: Input) {
  if (s.hero.cls === 'caballo') { s.scale = 1; stepCaballo(s, c, inp); }
  else stepAlfil(s, c, inp);
  habits(s);
}

// Los aprietes nuevos van al búfer
export function readButtons(s: State, inp: Input) {
  const p = s.hero, t = s.t;
  for (const k of BTNS) if (inp[k] && !p.prev[k]) p.buf = { k, t };
  p.prev = { atk: inp.atk, guard: inp.guard, dodge: inp.dodge, take: inp.take };
}
// El botón pedido no anda en el campo del Ancla: el aviso (una vez por apretón)
export function anchoredPress(s: State, c: Cfg, inp: Input, k: Btn) {
  const p = s.hero;
  if (inp[k] && !p.prev[k] && anchorAt(s, c, p.x, p.y)) { s.stats.anchored++; ev(s, 'anchored', { x: p.x, y: p.y }); }
}

// La elección de la contra: un apretón nuevo desde que entró el parry (el búfer de antes no cuenta)
function stepQte(s: State, c: Cfg, inp: Input) {
  const p = s.hero, t = s.t, f = s.foes.find(o => o.id === p.qte);
  if (!f || !grounded(f)) { p.act = A.NONE, p.qte = -1; return; }
  const pick = p.buf && p.buf.t >= p.actT ? p.buf.k : null;
  if (pick) p.buf = null;
  if (pick === 'atk') clavada(s, c, f, true);
  else if (pick === 'guard') desvio(s, c, f);
  else if (pick === 'dodge') {
    if (anchorAt(s, c, p.x, p.y)) { s.stats.anchored++; ev(s, 'anchored', { x: p.x, y: p.y }); } // la DIAGONAL no anda: elegí otra
    else diagonal(s, c, f, inp);
  }
  if (p.act === A.QTE && t - p.actT >= qteF(c)) clavada(s, c, f, false);
}

function stepAlfil(s: State, c: Cfg, inp: Input) {
  const p = s.hero, t = s.t;
  readButtons(s, inp);
  { const lf = lockTarget(s, c, ...wantOf(inp)); p.lock = lf ? lf.id : -1; }
  if (t < p.stopT) return;
  const el = t - p.actT;

  // Fin de lo que estaba haciendo
  if (p.act === A.GUARD && !inp.guard) { // soltar la guardia abre la ventana del parry
    p.act = A.PARRY, p.actT = t, p.parried = false, p.parryT = t;
    ev(s, 'parryOpen', { x: p.x, y: p.y });
  }
  if (p.act === A.PARRY && t - p.actT >= sec(c.PARRY_WIN)) {
    p.act = A.NONE;
    if (!p.parried) { p.guardLag = t + sec(c.PARRY_LAG), s.stats.lags++; ev(s, 'parryMiss', { x: p.x, y: p.y }); }
  }
  if (p.act === A.ATK) {
    const cb = CB[p.combo];
    if (el === cb.st + cb.ac && !p.hitAny) { // golpe al aire con piezas cerca: «a lo loco»
      s.stats.whiffs++;
      if (s.foes.some(f => active(f) && dist(f.x, f.y, p.x, p.y) < 6)) p.calma = Math.max(0, p.calma - c.CALMA_WHIFF);
    }
    if (el >= cb.tot) p.act = A.NONE;
  }
  if (p.act === A.COUNTER && el >= COUNTER_F) p.act = A.NONE;
  if (p.act === A.DIAG) {
    if (el === DIAG_F) diagonalCut(s, c);
    if (el >= DIAG_F + DIAG_REC) p.act = A.NONE;
  }
  if (p.act === A.SHOVE) {
    if (el === SHOVE_ST) shove(s, c);
    if (el >= SHOVE_F) p.act = A.NONE;
  }
  if (p.act === A.HURT && el >= HURT_F) p.act = A.NONE;
  if (p.act === A.TAKE) {
    if (el === TAKE_DASH) execute(s, c);
    if (el >= TAKE_F) p.act = A.NONE;
  }
  if (p.act === A.ULT) {
    const i = Math.floor(el / ULT_STEP), k = el % ULT_STEP;
    if (i < p.ult.length) {
      const f = s.foes.find(o => o.id === p.ult[i]);
      if (k === 0) p.sx = p.x, p.sy = p.y;
      if (f && active(f) && f.st !== 'thrown') {
        const [ux, uy] = norm(f.x - p.sx, f.y - p.sy), off = f.r + p.r + 0.15, q = Math.min(1, (k + 1) / ULT_HIT);
        p.dx = ux, p.dy = uy, p.fx = ux, p.fy = uy;
        p.x = p.sx + (f.x - ux * off - p.sx) * q, p.y = p.sy + (f.y - uy * off - p.sy) * q;
        if (k === ULT_HIT) jaqueHit(s, c, f, i);
      }
    } else if (el >= p.ult.length * ULT_STEP + ULT_END) p.act = A.NONE, p.ult = [];
    if (el === p.ult.length * ULT_STEP) ev(s, 'slow', { d: 0.35 });
  }
  if (p.act === A.QTE) stepQte(s, c, inp);

  // Lo que espera en el búfer
  if (p.buf && p.act !== A.QTE) {
    if (t - p.buf.t > BUF) p.buf = null;
    else if (canStart(s, c, p.buf.k)) { start(s, c, p.buf.k, inp); p.buf = null; }
  }

  // El tiempo lento: guardia sostenida (y la ventana que abre al soltarla) mientras haya Calma
  if (p.act === A.GUARD && !p.bt && t - p.actT >= sec(c.BT_DELAY) && p.calma > 0 && c.BT_SCALE < 1) { p.bt = true; ev(s, 'bt', { on: true }); }
  if (p.bt && p.act !== A.GUARD && p.act !== A.PARRY && p.act !== A.QTE) { p.bt = false; ev(s, 'bt', { on: false }); }
  if (p.bt && p.act !== A.QTE) {
    p.calma -= c.BT_DRAIN / (c.BT_SCALE * HZ), s.stats.bt++; // BT_DRAIN es por segundo real: un cuadro de sim dura 1/(BT_SCALE·HZ) s
    if (p.calma <= 0) { p.calma = 0, p.bt = false; ev(s, 'bt', { on: false, out: true }); }
  }
  // La Calma vuelve sola, despacio y hasta CALMA_REGEN_MAX, si hace 2 s que nada te toca y no estás en guardia (si
  // volviera sosteniéndola, el tiempo lento se prendería y apagaría cada cuadro)
  const hurtT = s.dir.dmgLog.length ? s.dir.dmgLog[s.dir.dmgLog.length - 1][0] : -999;
  if (!p.bt && p.act !== A.GUARD && p.act !== A.PARRY && t - hurtT > sec(2) && p.calma < c.CALMA_REGEN_MAX) p.calma = Math.min(c.CALMA_REGEN_MAX, p.calma + c.CALMA_REGEN / HZ);
  s.scale = p.act === A.QTE ? c.QTE_SCALE : p.bt ? c.BT_SCALE : 1;

  // Golpe activo
  if (p.act === A.ATK) {
    const cb = CB[p.combo], e = t - p.actT;
    if (e >= cb.st && e < cb.st + cb.ac) {
      const reach = c.ATK_REACH * (p.combo === 2 ? 1.15 : 1), cosA = Math.cos(75 * Math.PI / 180);
      for (const f of s.foes) {
        if (!active(f) || f.swingHit === p.swing) continue;
        const dx = f.x - p.x, dy = f.y - p.y, d = Math.hypot(dx, dy);
        if (d > reach + f.r || (d > 0.3 && (dx * p.dx + dy * p.dy) / d < cosA)) continue;
        f.swingHit = p.swing, p.hitAny = true;
        hitFoe(s, c, f, c.ATK_DMG * cb.dm, c.ATK_POST * cb.pm, 'golpe', p.dx * 3 * cb.dm, p.dy * 3 * cb.dm, p.combo === 2 ? 7 : 4);
        if (p.act !== A.ATK) break; // lo pincharon (o murió): el golpe no sigue
        if (p.combo === 2 && p.stopT <= t) p.stopT = t + 3, p.actT += 3; // pausa de golpe sin comerse cuadros del golpe
      }
    }
  }

  // Movimiento
  const [mx, my] = inp.mx * inp.mx + inp.my * inp.my > 1 ? norm(inp.mx, inp.my) : [inp.mx, inp.my];
  const moving = mx * mx + my * my > 0.04;
  const run = c.RUN * (p.carry ? 0.8 : 1);
  let tvx = 0, tvy = 0, acc = c.ACCEL, set = false, glide = false;
  const e = t - p.actT;
  switch (p.act) {
    case A.NONE:
      tvx = mx * run, tvy = my * run;
      if (moving) [p.fx, p.fy] = norm(mx, my);
      break;
    case A.GUARD: case A.PARRY: {
      tvx = mx * run * c.GUARD_SLOW, tvy = my * run * c.GUARD_SLOW;
      const f = s.foes.find(o => o.id === p.lock);
      if (inp.ax || inp.ay) [p.fx, p.fy] = norm(inp.ax, inp.ay);
      else if (f) [p.fx, p.fy] = norm(f.x - p.x, f.y - p.y);
      else if (moving) [p.fx, p.fy] = norm(mx, my);
      break;
    }
    case A.ATK: {
      const cb = CB[p.combo], w = cb.st + cb.ac;
      if (e < w) { const v = p.lunge / (w / HZ); p.vx = p.dx * v, p.vy = p.dy * v, set = true; }
      else acc = 30;
      break;
    }
    case A.COUNTER:
      if (e < 4) p.vx = p.dx * 4, p.vy = p.dy * 4, set = true;
      else acc = 40;
      break;
    case A.QTE: case A.SHOVE:
      p.vx = p.vy = 0, set = true;
      break;
    case A.DIAG: {
      const q = Math.min(1, e / DIAG_F), k = 1 - (1 - q) * (1 - q);
      if (e <= DIAG_F) p.x = p.sx + (p.jx - p.sx) * k, p.y = p.sy + (p.jy - p.sy) * k;
      p.vx = p.vy = 0, set = true, glide = true;
      break;
    }
    case A.ULT:
      p.vx = p.vy = 0, set = true, glide = true;
      break;
    case A.HURT:
      p.vx *= 0.86, p.vy *= 0.86, set = true;
      break;
    case A.TAKE: {
      const f = s.foes.find(o => o.id === p.take);
      if (e <= TAKE_DASH && f) {
        const k = Math.min(1, e / TAKE_DASH), off = f.r + p.r + 0.1;
        const gx = f.x - p.dx * off, gy = f.y - p.dy * off;
        p.x = p.sx + (gx - p.sx) * k, p.y = p.sy + (gy - p.sy) * k;
      }
      p.vx = p.vy = 0, set = true, glide = true;
      break;
    }
  }
  if (!set) {
    const ax = tvx - p.vx, ay = tvy - p.vy, l = Math.hypot(ax, ay), m = acc / HZ;
    if (l > m) p.vx += ax / l * m, p.vy += ay / l * m; else p.vx = tvx, p.vy = tvy;
  }
  if (!glide) p.x += p.vx / HZ, p.y += p.vy / HZ;
  pushOut(p, p.r);
}

// Hábitos que lee el Contrincante (solo con piezas en la sala), para las dos clases
function habits(s: State) {
  const p = s.hero, st = s.stats;
  if (s.foes.some(active)) {
    st.frames++;
    const sp = Math.hypot(p.vx, p.vy);
    if (sp < 0.4 && (p.act === A.NONE || p.act === A.GUARD)) st.still++;
    if (sp > 3) {
      const [vx, vy] = [p.vx / sp, p.vy / sp];
      if (vx * p.runDx + vy * p.runDy > 0.985) p.runT++; else p.runT = 0, p.runDx = vx, p.runDy = vy;
      if (p.runT > 90) st.straight++;
      let nf: Foe | null = null, nd = 6;
      for (const f of s.foes) if (grounded(f)) { const d = dist(f.x, f.y, p.x, p.y); if (d < nd) nd = d, nf = f; }
      if (nf && ((p.x - nf.x) * p.vx + (p.y - nf.y) * p.vy) / (nd || 1) > 3) st.flee++;
    } else p.runT = 0;
  }
}
