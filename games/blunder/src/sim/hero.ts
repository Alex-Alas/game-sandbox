// El Alfil (GDD §3.1): GOLPE (combo de 3 con imán), GUARDIA (parry perfecto 360° y después bloqueo frontal), PASO
// (esquiva invulnerable que atraviesa piezas) y DERRIBO (ejecución de lo roto; con derribos libres, de cualquier pieza).
// Los aprietes se recuerdan BUF cuadros (búfer) y se ejecutan en cuanto se puede.
import type { Cfg } from './params.ts';
import { A, BTNS, HZ, ev, sec, type State, type Input, type Btn, type Foe } from './state.ts';
import { pushOut } from './arena.ts';
import { active, addCalma, anchorAt, breakFoe, dist, grounded, hitFoe, kill, note, NAME } from './combat.ts';
import { heavy } from './foes.ts';
import { stepCaballo } from './caballo.ts';

const BUF = 8;
// Combo del GOLPE: arranque, activo, total, desde cuándo encadena, multiplicadores y avance (m/s)
const CB = [
  { st: 4, ac: 4, tot: 16, ch: 9, dm: 1, pm: 1, lunge: 3 },
  { st: 4, ac: 4, tot: 16, ch: 9, dm: 1, pm: 1, lunge: 3 },
  { st: 7, ac: 5, tot: 24, ch: 99, dm: 1.8, pm: 2, lunge: 5 },
];
export const COMBO = CB;
const HURT_F = 14, COUNTER_F = 12, TAKE_DASH = 8, TAKE_F = 20, DODGE_REC = 6;
export const dodgeF = (c: Cfg) => Math.max(4, sec(c.DODGE_T));

export const norm = (x: number, y: number): [number, number] => { const l = Math.hypot(x, y); return l > 1e-6 ? [x / l, y / l] : [0, 0]; };

// La pieza que derribaría DERRIBO ahora (la rota más cercana; con derribos libres, cualquiera)
export function takeTarget(s: State, c: Cfg): Foe | null {
  const p = s.hero;
  if (p.cls !== 'alfil') return null;
  let best: Foe | null = null, bd = 1e9;
  for (const f of s.foes) {
    if (!grounded(f)) continue;
    const d = dist(p.x, p.y, f.x, f.y) - f.r;
    if (d > c.TAKE_RANGE) continue;
    const score = d - (f.st === 'roto' ? 100 : 0);
    if ((f.st === 'roto' || p.free > 0) && score < bd) bd = score, best = f;
  }
  return best;
}

// El GOLPE (y el ZARPAZO) se tuerce hacia la pieza más cercana en la dirección pedida (imán suave)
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

function canStart(s: State, c: Cfg, k: Btn): boolean {
  const p = s.hero, el = s.t - p.actT, cb = CB[p.combo], df = dodgeF(c);
  if (p.carry && (k === 'atk' || k === 'take')) return false;
  switch (k) {
    case 'atk': return p.act === A.NONE || (p.act === A.ATK && el >= cb.ch && p.combo < 2) || (p.act === A.DODGE && el >= df);
    case 'guard': return s.t >= p.guardLag && (p.act === A.NONE || (p.act === A.ATK && el >= cb.st + cb.ac) || (p.act === A.DODGE && el >= df));
    case 'dodge': return s.t >= p.dodgeCd && !anchorAt(s, c, p.x, p.y) && (p.act === A.NONE || p.act === A.GUARD || (p.act === A.ATK && el >= cb.st + cb.ac));
    case 'take': return !!takeTarget(s, c) && (p.act === A.NONE || p.act === A.GUARD || p.act === A.ATK || p.act === A.DODGE);
  }
}

function start(s: State, c: Cfg, k: Btn, inp: Input) {
  const p = s.hero, t = s.t, [ax, ay] = aimOf(p, inp);
  switch (k) {
    case 'atk': {
      p.combo = p.act === A.ATK ? p.combo + 1 : 0;
      p.act = A.ATK, p.actT = t, p.swing = ++s.swingId, p.hitAny = false;
      [p.dx, p.dy] = autoAim(s, c, ax, ay);
      p.fx = p.dx, p.fy = p.dy;
      s.stats.swings++;
      ev(s, 'swing', { combo: p.combo, x: p.x, y: p.y, dx: p.dx, dy: p.dy });
      break;
    }
    case 'guard':
      p.act = A.GUARD, p.actT = t, p.parried = false;
      if (inp.ax || inp.ay || inp.mx * inp.mx + inp.my * inp.my > 0.04) p.fx = ax, p.fy = ay;
      ev(s, 'guard', { x: p.x, y: p.y });
      break;
    case 'dodge': {
      const [mx, my] = inp.mx * inp.mx + inp.my * inp.my > 0.04 ? norm(inp.mx, inp.my) : [-p.fx, -p.fy];
      p.act = A.DODGE, p.actT = t, p.dx = mx, p.dy = my;
      // DD-18 (apagado con DODGE_FATIGUE = 0): cada PASO a menos de 1,5 s del anterior suma recarga; la esquiva
      // perfecta la borra
      p.fatigue = t - p.lastDodgeT < sec(1.5) ? p.fatigue + c.DODGE_FATIGUE : 0, p.lastDodgeT = t;
      p.dodgeCd = t + sec(c.DODGE_CD + p.fatigue), p.invT = Math.max(p.invT, t + sec(c.DODGE_INV)), p.perfectDone = false;
      s.stats.dodges++;
      ev(s, 'dodge', { x: p.x, y: p.y, dx: mx, dy: my });
      break;
    }
    case 'take': {
      const f = takeTarget(s, c)!;
      if (f.st !== 'roto') p.free--;
      p.act = A.TAKE, p.actT = t, p.take = f.id, p.sx = p.x, p.sy = p.y;
      [p.dx, p.dy] = norm(f.x - p.x, f.y - p.y);
      p.fx = p.dx, p.fy = p.dy, p.invT = Math.max(p.invT, t + TAKE_F + 6);
      ev(s, 'takeStart', { x: p.x, y: p.y, id: f.id });
      break;
    }
  }
}

// El derribo llega: lo roto (o lo liviano, con derribo libre) muere; lo pesado sin romper queda roto
function execute(s: State, c: Cfg) {
  const p = s.hero, f = s.foes.find(e => e.id === p.take);
  if (!f || !active(f)) return;
  const roto = f.st === 'roto';
  s.stats.takes++;
  if (roto || !heavy(f)) {
    s.stats.dmgBy.derribo = (s.stats.dmgBy.derribo ?? 0) + Math.max(0, f.hp);
    kill(s, c, f, 'derribo');
  } else if (!hitFoe(s, c, f, 40, 999, 'derribo', p.dx * 3, p.dy * 3, 10) && f.st !== 'roto') breakFoe(s, c, f);
  const chain = s.t - p.lastTakeT < sec(3);
  p.lastTakeT = s.t, p.stopT = s.t + 6;
  ev(s, 'takedown', { x: f.x, y: f.y, chain });
  ev(s, 'slow', { d: 0.15 });
  note(s, 'b', chain ? '!!' : '!', `${chain ? 'Cadena: ' : ''}DERRIBO (${NAME[f.kind]})`);
  if (roto) addCalma(s, c, c.CALMA_TAKE);
}

export function stepHero(s: State, c: Cfg, inp: Input) {
  if (s.hero.cls === 'caballo') stepCaballo(s, c, inp);
  else stepAlfil(s, c, inp);
  habits(s);
}

// Los aprietes nuevos van al búfer; con el PASO anclado, el aviso (una vez por apretón)
export function readButtons(s: State, inp: Input) {
  const p = s.hero, t = s.t;
  for (const k of BTNS) if (inp[k] && !p.prev[k]) p.buf = { k, t };
  p.prev = { atk: inp.atk, guard: inp.guard, dodge: inp.dodge, take: inp.take };
}
export function anchoredPress(s: State, c: Cfg, inp: Input, k: Btn) {
  const p = s.hero;
  if (inp[k] && !p.prev[k] && anchorAt(s, c, p.x, p.y)) { s.stats.anchored++; ev(s, 'anchored', { x: p.x, y: p.y }); }
}

function stepAlfil(s: State, c: Cfg, inp: Input) {
  const p = s.hero, t = s.t;
  anchoredPress(s, c, inp, 'dodge');
  for (const k of BTNS) if (inp[k] && !p.prev[k]) p.buf = { k, t };
  p.prev = { atk: inp.atk, guard: inp.guard, dodge: inp.dodge, take: inp.take };
  if (t < p.stopT) return;
  const el = t - p.actT, df = dodgeF(c);

  // Fin de lo que estaba haciendo
  if (p.act === A.GUARD && !inp.guard) {
    p.act = A.NONE;
    if (!p.parried) p.guardLag = t + sec(c.PARRY_LAG), s.stats.lags++;
  }
  if (p.act === A.ATK) {
    const cb = CB[p.combo];
    if (el === cb.st + cb.ac && !p.hitAny) { // golpe al aire con piezas cerca: «a lo loco»
      s.stats.whiffs++;
      if (s.foes.some(f => active(f) && dist(f.x, f.y, p.x, p.y) < 6)) p.calma = Math.max(0, p.calma - c.CALMA_WHIFF);
    }
    if (el >= cb.tot) p.act = A.NONE;
  }
  if (p.act === A.DODGE && el >= df + DODGE_REC) p.act = A.NONE;
  if (p.act === A.COUNTER && el >= COUNTER_F) p.act = A.NONE;
  if (p.act === A.HURT && el >= HURT_F) p.act = A.NONE;
  if (p.act === A.TAKE) {
    if (el === TAKE_DASH) execute(s, c);
    if (el >= TAKE_F) p.act = A.NONE;
  }

  // Lo que espera en el búfer
  if (p.buf) {
    if (t - p.buf.t > BUF) p.buf = null;
    else if (canStart(s, c, p.buf.k)) { start(s, c, p.buf.k, inp); p.buf = null; }
  }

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
        if (p.combo === 2 && p.stopT <= t) p.stopT = t + 3, p.actT += 3; // pausa de golpe sin comerse cuadros del golpe
      }
    }
  }

  // Movimiento
  const [mx, my] = inp.mx * inp.mx + inp.my * inp.my > 1 ? norm(inp.mx, inp.my) : [inp.mx, inp.my];
  const moving = mx * mx + my * my > 0.04;
  const run = c.RUN * (p.carry ? 0.8 : 1);
  let tvx = 0, tvy = 0, acc = c.ACCEL, set = false;
  const e = t - p.actT;
  switch (p.act) {
    case A.NONE:
      tvx = mx * run, tvy = my * run;
      if (moving) [p.fx, p.fy] = norm(mx, my);
      break;
    case A.GUARD:
      tvx = mx * run * c.GUARD_SLOW, tvy = my * run * c.GUARD_SLOW;
      if (inp.ax || inp.ay) [p.fx, p.fy] = norm(inp.ax, inp.ay);
      else if (moving) [p.fx, p.fy] = norm(mx, my);
      break;
    case A.ATK: {
      const cb = CB[p.combo];
      if (e < cb.st + cb.ac) p.vx = p.dx * cb.lunge, p.vy = p.dy * cb.lunge, set = true;
      else acc = 30;
      break;
    }
    case A.DODGE:
      if (e < df) { const v = c.DODGE_D / (df / HZ); p.vx = p.dx * v, p.vy = p.dy * v, set = true; }
      else tvx = mx * run * 0.3, tvy = my * run * 0.3;
      break;
    case A.COUNTER:
      if (e < 4) p.vx = p.dx * 5, p.vy = p.dy * 5, set = true;
      else acc = 40;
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
      p.vx = p.vy = 0, set = true;
      break;
    }
  }
  if (!set) {
    const ax = tvx - p.vx, ay = tvy - p.vy, l = Math.hypot(ax, ay), m = acc / HZ;
    if (l > m) p.vx += ax / l * m, p.vy += ay / l * m; else p.vx = tvx, p.vy = tvy;
  }
  if (p.act !== A.TAKE) p.x += p.vx / HZ, p.y += p.vy / HZ;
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
