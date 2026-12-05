// El Caballo (GDD §3.2): EMBESTIR. Sin esquiva ni guardia: se defiende atacando.
// SALTO (tercera ranura, la del DESPEJE) solo cae sobre una presa a JUMP_R (pasa por encima de las demás, invulnerable en el vuelo);
// caer sobre un aviso BLANCO lo CORTA (la pieza queda ROTA), sobre uno ROJO no (superarmadura: hay que saltar a otra).
// ZARPAZO (ranura GOLPE): combo de 4 rápido. DESGARRO (ranura GUARDIA): agarra lo de adelante; lo liviano lo levanta
// (mantener) y lo lanza al soltar contra el resto; lo pesado lo desgarra en el lugar (al Caparazón lo da vuelta, al
// Ancla le arranca la cadena); al Brote lo arranca y lo ROTO lo ejecuta. Lo que está atacando no se deja levantar. FRENESÍ (ranura DERRIBO): con la carga llena,
// un rugido que empuja y FRENZY_T s sin Hambre, comiendo el doble y saltando sin recarga.
// Hambre: la vida se consume sola con piezas en la sala y cada golpe la devuelve (feed en combat.ts).
import type { Cfg } from './params.ts';
import { A, HZ, ev, sec, type State, type Input, type Btn, type Foe } from './state.ts';
import { pushOut, segClear } from './arena.ts';
import { MASS, NAME, active, anchorAt, breakFoe, dist, feed, finish, grounded, hitFoe, inFront, note, thorns } from './combat.ts';
import { isRed, slamThrown } from './foes.ts';
import { aimOf, anchoredPress, autoAim, norm, readButtons } from './hero.ts';

const BUF = 8;
// ZARPAZO: arranque, activo, total, desde cuándo encadena, multiplicadores y avance (m/s); el cuarto rastrilla
export const ZCB = [
  { st: 3, ac: 3, tot: 11, ch: 6, dm: 1, pm: 1, lunge: 3.5 },
  { st: 3, ac: 3, tot: 11, ch: 6, dm: 1, pm: 1, lunge: 3.5 },
  { st: 3, ac: 3, tot: 11, ch: 6, dm: 1, pm: 1, lunge: 3.5 },
  { st: 6, ac: 4, tot: 20, ch: 99, dm: 1.8, pm: 2.2, lunge: 6 },
];
const GRAB_ST = 5, GRAB_END = 14, THROW_F = 8, ROAR_F = 18, HURT_F = 14, FLY_H = 1.6;
export const jumpF = (c: Cfg) => Math.max(8, sec(c.JUMP_T));
export const jumpEnd = (c: Cfg) => jumpF(c) + sec(c.JUMP_LAG);
export const frenzied = (s: State) => s.t < s.hero.frenzyT;
// Altura del Caballo en el vuelo (para el dibujo): parábola de FLY_H m
export function heroHeight(s: State, c: Cfg) {
  const p = s.hero;
  if (p.act !== A.JUMP) return 0;
  const k = (s.t - p.actT) / jumpF(c);
  return k >= 1 ? 0 : 4 * FLY_H * k * (1 - k);
}

// Hacia dónde busca presa: la mira (ratón, stick derecho), el joystick o, sin ninguno, adelante (y si ahí no hay
// nada, la más cercana). strict = la dirección la pidió el jugador: solo vale lo que está hacia ahí.
function jumpDir(p: State['hero'], inp: Input): [number, number, boolean] {
  if (inp.ax * inp.ax + inp.ay * inp.ay > 1e-4) return [...norm(inp.ax, inp.ay), true];
  if (inp.mx * inp.mx + inp.my * inp.my > 0.04) return [...norm(inp.mx, inp.my), true];
  return [p.fx, p.fy, false];
}

// La presa del SALTO: a JUMP_R, con la recta libre de pilares, fuera del campo de un Ancla (y el Caballo tampoco
// puede estar adentro). Gana la más cercana en la dirección pedida.
export function jumpTarget(s: State, c: Cfg, dx: number, dy: number, strict: boolean): Foe | null {
  const p = s.hero;
  if (anchorAt(s, c, p.x, p.y)) return null;
  let best: Foe | null = null, bd = 1e9, near: Foe | null = null, nd = 1e9;
  for (const f of s.foes) {
    if (!grounded(f)) continue;
    const ex = f.x - p.x, ey = f.y - p.y, d = Math.hypot(ex, ey);
    if (d > c.JUMP_R + f.r || !segClear(p.x, p.y, f.x, f.y, 0.1) || anchorAt(s, c, f.x, f.y)) continue;
    const cos = d < 0.01 ? 1 : (ex * dx + ey * dy) / d, sc = d * (2 - cos);
    if (cos >= 0.25 && sc < bd) bd = sc, best = f;
    if (d < nd) nd = d, near = f;
  }
  return best ?? (strict ? null : near);
}

function canStart(s: State, c: Cfg, k: Btn, prey: Foe | null): boolean {
  const p = s.hero, el = s.t - p.actT, cb = ZCB[p.combo];
  const free = p.act === A.NONE || (p.act === A.THROW && el >= 4), afterSwing = p.act === A.ATK && el >= cb.st + cb.ac;
  if (p.carry && k !== 'dodge') return false;
  switch (k) {
    case 'atk': return p.act === A.ATK ? el >= cb.ch && p.combo < 3 : free;
    case 'guard': return free || afterSwing;
    case 'dodge': return !!prey && s.t >= p.dodgeCd && (free || afterSwing);
    case 'take': return p.frenzy >= 1 && !frenzied(s) && (free || afterSwing || p.act === A.HURT || p.act === A.HOLD);
  }
}

function start(s: State, c: Cfg, k: Btn, inp: Input, prey: Foe | null) {
  const p = s.hero, t = s.t, [ax, ay] = aimOf(p, inp);
  switch (k) {
    case 'atk': {
      p.combo = p.act === A.ATK ? p.combo + 1 : 0;
      p.act = A.ATK, p.actT = t, p.swing = ++s.swingId, p.hitAny = false;
      [p.dx, p.dy] = autoAim(s, c, ax, ay);
      p.fx = p.dx, p.fy = p.dy;
      s.stats.swings++;
      ev(s, 'swing', { combo: p.combo, x: p.x, y: p.y, dx: p.dx, dy: p.dy, cls: 'caballo' });
      break;
    }
    case 'dodge': { // SALTO
      const f = prey!, jf = jumpF(c);
      p.act = A.JUMP, p.actT = t, p.take = f.id, p.sx = p.x, p.sy = p.y, p.jlost = -1;
      [p.dx, p.dy] = norm(f.x - p.x, f.y - p.y);
      p.fx = p.dx, p.fy = p.dy;
      p.jx = f.x + p.dx * (f.r + p.r + 0.1), p.jy = f.y + p.dy * (f.r + p.r + 0.1);
      p.invT = Math.max(p.invT, t + jf);
      p.dodgeCd = t + jf + (frenzied(s) ? 4 : sec(c.JUMP_CD));
      s.stats.jumps++;
      if (f.st === 'move' || f.st === 'flee') s.stats.loose++; // saltarle a lo que no se comprometió: sin leer
      ev(s, 'jump', { x: p.x, y: p.y, tx: p.jx, ty: p.jy, id: f.id });
      break;
    }
    case 'guard': // DESGARRO: arranca; agarra en el cuadro GRAB_ST
      p.act = A.GRAB, p.actT = t;
      [p.dx, p.dy] = autoAim(s, c, ax, ay);
      p.fx = p.dx, p.fy = p.dy;
      ev(s, 'grabStart', { x: p.x, y: p.y });
      break;
    case 'take': { // FRENESÍ
      if (p.act === A.HOLD) throwIt(s, c, inp);
      p.act = A.ROAR, p.actT = t, p.frenzy = 0, p.frenzyT = t + ROAR_F + sec(c.FRENZY_T), p.invT = Math.max(p.invT, t + ROAR_F);
      s.stats.frenzies++;
      for (const f of s.foes) {
        if (!grounded(f)) continue;
        const d = dist(f.x, f.y, p.x, p.y);
        if (d > 3.2) continue;
        const [ux, uy] = norm(f.x - p.x, f.y - p.y);
        hitFoe(s, c, f, 4, 14, 'frenesi', ux * 7, uy * 7, 8);
      }
      ev(s, 'frenzy', { x: p.x, y: p.y });
      ev(s, 'slow', { d: 0.25 });
      note(s, 'b', '!', 'FRENESÍ');
      break;
    }
  }
}

// El salto llega: pisotón sobre la presa (si sigue ahí)
function land(s: State, c: Cfg) {
  const p = s.hero, t = s.t, f = s.foes.find(e => e.id === p.take);
  p.landT = t, p.x = p.jx, p.y = p.jy;
  if (!f || !grounded(f) || p.jlost === f.id || dist(f.x, f.y, p.x, p.y) > f.r + p.r + 1) {
    s.stats.voids++;
    p.stopT = t + sec(0.3); // al vacío: el aterrizaje se alarga
    ev(s, 'land', { x: p.x, y: p.y, void: true });
    if (f?.kind === 'fatuo') note(s, 'b', '?', 'Saltaste a un Fuego Fatuo y se fue', 'Si lo perseguís se teletransporta: esperá a que avise (ahí no se mueve) y saltale encima.');
    return;
  }
  ev(s, 'land', { x: p.x, y: p.y, id: f.id });
  if (p.carry) return; // con la corona el pisotón no pega
  const cut = f.st === 'wind' && !isRed(f) && f.kind !== 'erizo';
  const punish = f.st === 'rec' || f.st === 'open' || f.st === 'roto';
  const fr = frenzied(s) ? 1.4 : 1;
  // Superarmadura de lo ROJO (DD-19): el pisotón le saca vida y postura, pero no lo rompe mientras avisa o golpea
  const armored = isRed(f) && (f.st === 'wind' || f.st === 'act');
  const post = c.JUMP_POST * (punish ? 1.5 : 1);
  const killed = hitFoe(s, c, f, c.JUMP_DMG * (punish ? 1.4 : 1) * fr, armored ? Math.min(post, Math.max(0, f.post - 1)) : post, 'salto', p.dx * 4, p.dy * 4, 6, [p.sx, p.sy]);
  if (f.kind === 'caparazon' && f.st !== 'open' && f.st !== 'roto' && f.st !== 'dead') p.stopT = t + sec(0.25); // rebota
  if (cut && !killed && f.st !== 'roto' && f.st !== 'dead') { // corta: la pieza queda ROTA (a la Dama le saca postura)
    if (f.kind === 'dama') { // a la Dama le saca postura y le corta el barrido
      hitFoe(s, c, f, 0, 45, 'salto', 0, 0, 6);
      if (f.st === 'wind') f.st = 'rec', f.stT = t, f.hitDone = true;
    }
    else breakFoe(s, c, f);
  }
  if (cut) {
    s.stats.cuts++;
    feed(s, c, c.FEED_BIG * 1.5, 5);
    ev(s, 'cut', { x: f.x, y: f.y, id: f.id });
    ev(s, 'slow', { d: 0.18 });
    note(s, 'b', '!', `SALTO: cortaste a un ${NAME[f.kind]}`);
  } else if (s.hero.act !== A.HURT) feed(s, c, c.FEED_BIG, 3);
}

// DESGARRO: lo que tiene adelante
function grab(s: State, c: Cfg) {
  const p = s.hero, t = s.t;
  let f: Foe | null = null, bd = 1e9;
  for (const e of s.foes) {
    if (!grounded(e)) continue;
    const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
    if (d > c.GRAB_R + e.r) continue;
    const cos = d < 0.3 ? 1 : (dx * p.dx + dy * p.dy) / d;
    if (cos < 0.35) continue;
    const sc = d * (2 - cos);
    if (sc < bd) bd = sc, f = e;
  }
  if (!f) { ev(s, 'grabMiss', { x: p.x, y: p.y }); return; }
  s.stats.grabs++;
  const [ux, uy] = norm(f.x - p.x, f.y - p.y);
  if (f.st === 'roto' || f.kind === 'colgada' || f.kind === 'brote') { // ejecución (y el Brote, de raíz)
    const chain = t - p.lastTakeT < sec(3), brote = f.kind === 'brote';
    s.stats.takes++;
    finish(s, c, f, 'desgarro');
    p.lastTakeT = t, p.stopT = t + 5;
    feed(s, c, c.FEED_BIG * 1.5, 4);
    ev(s, 'rip', { x: f.x, y: f.y, chain });
    ev(s, 'slow', { d: 0.15 });
    note(s, 'b', chain ? '!!' : '!', brote ? 'Arrancaste un Brote de raíz' : `${chain ? 'Cadena: ' : ''}DESGARRO (${NAME[f.kind]})`);
    return;
  }
  if (f.kind === 'erizo' && inFront(f, p.x, p.y)) { thorns(s, c, f, 'desgarro'); return; }
  if (f.kind === 'caparazon' && f.st !== 'open') { // lo da vuelta: queda ABIERTO 1,5 veces más
    f.st = 'open', f.stT = t + Math.round(0.5 * sec(c.OPEN_T)), f.openDmg = 0, f.hitDone = true;
    feed(s, c, c.FEED_BIG, 2);
    ev(s, 'flip', { x: f.x, y: f.y, id: f.id });
    note(s, 'b', '!', 'DESGARRO: diste vuelta un Caparazón');
    return;
  }
  if (MASS[f.kind] >= 3) { // pesado: lo desgarra en el lugar (postura)
    hitFoe(s, c, f, 8, 30, 'desgarro', ux * 2, uy * 2, 8);
    feed(s, c, c.FEED_BIG, 2);
    ev(s, 'tear', { x: f.x, y: f.y, id: f.id, kind: f.kind });
    return;
  }
  if (f.st === 'wind' || f.st === 'act') { // lo que está atacando no se deja levantar: se zafa (y el golpe sigue)
    p.stopT = t + 6;
    ev(s, 'slip', { x: f.x, y: f.y, id: f.id });
    note(s, 'b', '?', `Quisiste levantar un ${NAME[f.kind]} que atacaba`, 'Lo que avisa no se deja agarrar: a lo BLANCO saltale encima (lo cortás) y agarralo después, cuando se recupera.');
    return;
  }
  f.st = 'held', f.stT = t, f.vx = f.vy = 0, f.hitDone = true;
  p.grab = f.id, p.act = A.HOLD, p.actT = t;
  feed(s, c, c.FEED_BIG * 0.5, 1);
  ev(s, 'grab', { x: f.x, y: f.y, id: f.id });
}

// Suelta la pieza en alto hacia la mira: vuela hasta chocar (foes.ts → stepThrown)
function throwIt(s: State, c: Cfg, inp: Input) {
  const p = s.hero, t = s.t, f = s.foes.find(e => e.id === p.grab);
  p.grab = -1, p.act = A.THROW, p.actT = t;
  if (!f || f.st !== 'held') return;
  const [ax, ay] = autoAim(s, c, ...aimOf(p, inp));
  p.fx = ax, p.fy = ay;
  f.st = 'thrown', f.stT = t, f.dx = ax, f.dy = ay, f.swingHit = 0;
  f.x = p.x + ax * (p.r + f.r + 0.15), f.y = p.y + ay * (p.r + f.r + 0.15);
  f.vx = ax * c.THROW_V, f.vy = ay * c.THROW_V;
  ev(s, 'throw', { x: f.x, y: f.y, id: f.id, dx: ax, dy: ay });
  // Pegada a la pared o a un pilar: la corrección le frena la velocidad hacia el muro, así que el choque va acá
  const vx = f.vx, vy = f.vy;
  if (pushOut(f, f.r) && (f.vx !== vx || f.vy !== vy)) slamThrown(s, c, f);
}

export function stepCaballo(s: State, c: Cfg, inp: Input) {
  const p = s.hero, t = s.t;
  anchoredPress(s, c, inp, 'dodge');
  readButtons(s, inp);
  // El Hambre: con piezas en la sala (o por caer), salvo en FRENESÍ
  if (!s.over && !frenzied(s) && (s.foes.some(active) || s.marks.length)) {
    p.hp -= c.HUNGER / HZ;
    if (p.hp <= 0) {
      p.hp = 0, s.over = 'dead', s.overT = t;
      note(s, 'b', '?', 'Te consumió el Hambre', 'El Caballo vive de pegar: cada golpe te devuelve vida. No esperes: saltá a la próxima presa.', 10);
      ev(s, 'dead', { x: p.x, y: p.y });
      return;
    }
  }
  const [jdx, jdy, strict] = jumpDir(p, inp);
  let prey = jumpTarget(s, c, jdx, jdy, strict);
  p.prey = prey ? prey.id : -1;
  if (t < p.stopT) return;
  const el = t - p.actT, jf = jumpF(c);

  // Fin de lo que estaba haciendo
  if (p.act === A.ATK) {
    const cb = ZCB[p.combo];
    if (el === cb.st + cb.ac && !p.hitAny) s.stats.whiffs++;
    if (el >= cb.tot) p.act = A.NONE;
  }
  if (p.act === A.JUMP) {
    if (el === jf) land(s, c);
    if (p.act === A.JUMP && el >= jumpEnd(c)) p.act = A.NONE;
  }
  if (p.act === A.GRAB) {
    if (el === GRAB_ST) grab(s, c);
    if (p.act === A.GRAB && el >= GRAB_END) p.act = A.NONE;
  }
  if (p.act === A.HOLD) {
    const f = s.foes.find(e => e.id === p.grab);
    if (!f || f.st !== 'held') p.act = A.NONE, p.grab = -1;
    else if (!inp.guard || el >= sec(c.HOLD_T)) throwIt(s, c, inp);
  }
  if (p.act === A.THROW && t - p.actT >= THROW_F) p.act = A.NONE; // actT vigente: throwIt pudo empezarlo recién
  if (p.act === A.ROAR && el >= ROAR_F) p.act = A.NONE;
  if (p.act === A.HURT && el >= HURT_F) p.act = A.NONE;

  // Lo que espera en el búfer (si el aterrizaje mató a la presa elegida, se busca otra)
  if (prey && !grounded(prey)) prey = jumpTarget(s, c, jdx, jdy, strict), p.prey = prey ? prey.id : -1;
  if (p.buf) {
    if (t - p.buf.t > BUF) p.buf = null;
    else if (canStart(s, c, p.buf.k, prey)) { start(s, c, p.buf.k, inp, prey); p.buf = null; }
  }

  // ZARPAZO activo (también rompe los tiros que le llegan de frente)
  if (p.act === A.ATK) {
    const cb = ZCB[p.combo], e = t - p.actT;
    if (e >= cb.st && e < cb.st + cb.ac) {
      const reach = c.Z_REACH * (p.combo === 3 ? 1.15 : 1), cosA = Math.cos(80 * Math.PI / 180), fr = frenzied(s) ? 1.4 : 1;
      for (const f of s.foes) {
        if (!grounded(f) || f.swingHit === p.swing) continue;
        const dx = f.x - p.x, dy = f.y - p.y, d = Math.hypot(dx, dy);
        if (d > reach + f.r || (d > 0.3 && (dx * p.dx + dy * p.dy) / d < cosA)) continue;
        f.swingHit = p.swing, p.hitAny = true;
        const hp0 = p.hp;
        hitFoe(s, c, f, c.Z_DMG * cb.dm * fr, c.Z_POST * cb.pm, 'zarpazo', p.dx * 2.5 * cb.dm, p.dy * 2.5 * cb.dm, p.combo === 3 ? 6 : 3);
        if (p.hp >= hp0) feed(s, c, c.FEED * cb.dm, cb.dm); // las espinas no alimentan
        if (p.act !== A.ATK) break; // lo pincharon
        if (p.combo === 3 && p.stopT <= t) p.stopT = t + 3, p.actT += 3;
      }
      s.bolts = s.bolts.filter(b => {
        if (b.refl) return true;
        const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy);
        if (d > reach + 0.3 || (d > 0.3 && (dx * p.dx + dy * p.dy) / d < cosA)) return true;
        ev(s, 'swat', { x: b.x, y: b.y });
        return false;
      });
    }
  }

  // Movimiento
  const [mx, my] = inp.mx * inp.mx + inp.my * inp.my > 1 ? norm(inp.mx, inp.my) : [inp.mx, inp.my];
  const moving = mx * mx + my * my > 0.04;
  const run = c.C_RUN * (p.carry ? 0.8 : 1);
  let tvx = 0, tvy = 0, acc = c.C_ACCEL, set = false;
  const e = t - p.actT;
  switch (p.act) {
    case A.NONE:
      tvx = mx * run, tvy = my * run;
      if (moving) [p.fx, p.fy] = norm(mx, my);
      break;
    case A.ATK: {
      const cb = ZCB[p.combo];
      if (e < cb.st + cb.ac) p.vx = p.dx * cb.lunge, p.vy = p.dy * cb.lunge, set = true;
      else acc = 30;
      break;
    }
    case A.JUMP: {
      const f = s.foes.find(o => o.id === p.take);
      if (e < jf) {
        if (f && grounded(f) && p.jlost !== f.id) p.jx = f.x + p.dx * (f.r + p.r + 0.1), p.jy = f.y + p.dy * (f.r + p.r + 0.1);
        const k = (e + 1) / jf;
        p.x = p.sx + (p.jx - p.sx) * k, p.y = p.sy + (p.jy - p.sy) * k;
      }
      p.vx = p.vy = 0, set = true;
      break;
    }
    case A.GRAB: case A.THROW: p.vx *= 0.8, p.vy *= 0.8, set = true; break;
    case A.HOLD:
      tvx = mx * run * 0.7, tvy = my * run * 0.7;
      if (inp.ax || inp.ay) [p.fx, p.fy] = norm(inp.ax, inp.ay);
      else if (moving) [p.fx, p.fy] = norm(mx, my);
      break;
    case A.ROAR: p.vx = p.vy = 0, set = true; break;
    case A.HURT: p.vx *= 0.86, p.vy *= 0.86, set = true; break;
  }
  if (!set) {
    const ax = tvx - p.vx, ay = tvy - p.vy, l = Math.hypot(ax, ay), m = acc / HZ;
    if (l > m) p.vx += ax / l * m, p.vy += ay / l * m; else p.vx = tvx, p.vy = tvy;
  }
  if (p.act !== A.JUMP) p.x += p.vx / HZ, p.y += p.vy / HZ;
  pushOut(p, p.r);
  // La pieza en alto va con él
  if (p.act === A.HOLD) { const f = s.foes.find(o => o.id === p.grab); if (f) f.x = p.x, f.y = p.y, f.vx = f.vy = 0; }
}
