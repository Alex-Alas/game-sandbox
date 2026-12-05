// Las piezas (GDD §4): cada una castiga un hábito. Nivel 0 (F1): Peón, Sabueso, Morterista, Brote/Flor, Caparazón,
// Tirador. Nivel 2, las contras del Caballo (F2), que le preguntan algo también al Alfil: Erizo (pegarle de frente
// pincha; gira despacio), Fuego Fatuo (se teletransporta si lo perseguís; solo se lo agarra cuando ataca) y Ancla (en su
// campo no hay SALTO ni DIAGONAL). Las contras del Alfil (F2), que también le preguntan al Caballo: Verdugo (hachazos ROJOS,
// dos seguidos), Enjambre (bichitos que pican de a muchos: el parry rinde poco) y Fintero (el primer aviso es un amago;
// el golpe de verdad viene después, más corto y de costado). Estados: spawn → move → wind (aviso, la dirección sigue al héroe el 60 % y se traba) →
// act → rec (el Caparazón: open) → move; roto (postura en cero), flee (la pieza colgada), held (en alto en las manos
// del Caballo) y thrown (lanzada). Los morteros (círculos ROJOS) y los tiros (BLANCOS, predictivos) viven en s.shells
// y s.bolts.
import type { Cfg } from './params.ts';
import { A, HZ, sec, ev, type State, type Foe, type Kind, type Afijo } from './state.ts';
import { pushOut, segClear, SPAWN_PTS, W, H } from './arena.ts';
import { MASS, NAME, active, alive, attackHero, breakFoe, feed, grounded, hitFoe, inFront, isPurple, kill, note, dist } from './combat.ts';
import { takeMul } from './dmg.ts';
import { thinkDama, DAMA } from './boss.ts';
import { rnd, rndRange } from './rng.ts';

// chain = hachazos extra encadenados si seguís al alcance; feint = el primer aviso es un amago; wind2 = el aviso de lo que
// viene después (el segundo hachazo, el golpe de verdad del Fintero)
type Melee = { range: number, wind: number, act: number, rec: number, dmg: number, reach: number, arc: number, red: boolean, cd: number,
  chain?: number, feint?: boolean, wind2?: number, purple?: boolean };
type Lunge = { range: number, wind: number, act: number, rec: number, dmg: number, len: number, cd: number };
export type KindDef = {
  hp: number, post: number, r: number, speed: number, mat: number,
  melee?: Melee, lunge?: Lunge, keep?: [number, number],
  mortar?: { every: number, wind: number, fly: number, r: number, dmg: number },
  shot?: { every: number, wind: number, speed: number, dmg: number },
  turn?: number, // giro máximo (rad/s): el Erizo se da vuelta despacio
  coal?: { every: number, wind: number, fly: number, r: number }, // el Brasero: tira brasas que dejan fuego
  drum?: { every: number, wind: number }, // el Tambor: redobla y potencia a las de alrededor
};
export const KINDS: Record<Kind, KindDef> = {
  peon: { hp: 30, post: 30, r: 0.4, speed: 2.4, mat: 1, melee: { range: 1.6, wind: 0.6, act: 0.12, rec: 0.8, dmg: 10, reach: 1.8, arc: 70, red: false, cd: 0.5 } },
  sabueso: { hp: 25, post: 20, r: 0.42, speed: 6.2, mat: 2, lunge: { range: 4.2, wind: 0.45, act: 0.24, rec: 0.8, dmg: 12, len: 4.4, cd: 1 } },
  morterista: { hp: 35, post: 25, r: 0.5, speed: 1.6, mat: 3, keep: [7, 11], mortar: { every: 2.6, wind: 0.35, fly: 1.1, r: 1.6, dmg: 18 } },
  brote: { hp: 15, post: 10, r: 0.35, speed: 0, mat: 1 },
  flor: { hp: 80, post: 60, r: 0.7, speed: 1.3, mat: 3, melee: { range: 2.1, wind: 1.1, act: 0.15, rec: 1, dmg: 20, reach: 2.4, arc: 360, red: true, cd: 1.6 } }, // DD-35: avisa más y alcanza menos
  caparazon: { hp: 60, post: 40, r: 0.62, speed: 1.8, mat: 3, melee: { range: 1.9, wind: 0.8, act: 0.12, rec: 0.25, dmg: 16, reach: 2.2, arc: 80, red: false, cd: 0.8 } },
  tirador: { hp: 25, post: 20, r: 0.4, speed: 2.6, mat: 2, keep: [6, 9], shot: { every: 2.2, wind: 0.5, speed: 11, dmg: 10 } },
  colgada: { hp: 40, post: 999, r: 0.45, speed: 4.3, mat: 0 },
  erizo: { hp: 45, post: 35, r: 0.5, speed: 2.1, mat: 3, turn: 2.4, melee: { range: 1.7, wind: 0.6, act: 0.12, rec: 0.7, dmg: 12, reach: 1.9, arc: 80, red: false, cd: 0.7 } },
  fatuo: { hp: 18, post: 14, r: 0.35, speed: 3.6, mat: 2, melee: { range: 1.4, wind: 0.5, act: 0.1, rec: 0.7, dmg: 9, reach: 1.6, arc: 110, red: false, cd: 0.6 } },
  ancla: { hp: 70, post: 50, r: 0.6, speed: 1.1, mat: 4, melee: { range: 1.9, wind: 0.85, act: 0.15, rec: 0.9, dmg: 16, reach: 2.2, arc: 360, red: false, cd: 1 } },
  verdugo: { hp: 80, post: 60, r: 0.6, speed: 2.0, mat: 4, melee: { range: 1.9, wind: 0.8, act: 0.15, rec: 1.1, dmg: 22, reach: 2.4, arc: 120, red: true, cd: 1, chain: 1, wind2: 0.5 } },
  enjambre: { hp: 8, post: 6, r: 0.25, speed: 4.4, mat: 1, melee: { range: 0.9, wind: 0.3, act: 0.08, rec: 0.45, dmg: 5, reach: 1.1, arc: 120, red: false, cd: 0.5 } },
  fintero: { hp: 40, post: 30, r: 0.42, speed: 3.0, mat: 3, melee: { range: 1.6, wind: 0.55, act: 0.12, rec: 0.8, dmg: 22, reach: 1.9, arc: 80, red: false, cd: 0.8, feint: true, wind2: 0.28 } },
  // Nivel 1 (F3): contra la comodidad. El Escudero tapa con el escudo a la pieza que protege; el Brasero quita lugar
  // con fuego; el Tambor potencia a las de alrededor escondido detrás de la masa; el Carcelero agarra (MORADO).
  escudero: { hp: 40, post: 40, r: 0.48, speed: 2.6, mat: 2, turn: 3.2, melee: { range: 1.5, wind: 0.55, act: 0.12, rec: 0.7, dmg: 9, reach: 1.7, arc: 90, red: false, cd: 1.2 } },
  brasero: { hp: 30, post: 25, r: 0.45, speed: 1.8, mat: 2, keep: [5, 9], coal: { every: 2.8, wind: 0.45, fly: 0.9, r: 1.4 } },
  tambor: { hp: 35, post: 30, r: 0.5, speed: 2.4, mat: 3, keep: [7, 11], drum: { every: 5, wind: 0.6 } },
  carcelero: { hp: 45, post: 35, r: 0.48, speed: 2.8, mat: 3, melee: { range: 1.7, wind: 0.7, act: 0.12, rec: 0.9, dmg: 16, reach: 1.9, arc: 90, red: false, cd: 1, purple: true } },
  // El jefe del Acto 1 (boss.ts): su melee es el barrido BLANCO; la vida y la postura salen de BOSS_HP y BOSS_POST
  dama: { hp: 700, post: 160, r: 1, speed: 2.4, mat: 0, melee: { range: 3.2, wind: 0.75, act: 0.15, rec: 0.8, dmg: 18, reach: 2.9, arc: 200, red: false, cd: 0.6 } },
};
// El aviso de una pieza (para el render y el bot): cuántos cuadros dura su preparación
// (el élite Veloz avisa ×0,8; un aviso que empezó con el redoble del Tambor, ÷DRUM_K)
export const windF = (c: Cfg, f: Foe) => {
  const d = KINDS[f.kind], m = d.melee;
  const w = f.kind === 'dama' ? [m!.wind, DAMA.charge.wind, DAMA.charge.wind2, DAMA.grab.wind][f.wn] ?? m!.wind
    : (m && f.wn > 0 ? m.wind2 : undefined) ?? m?.wind ?? d.lunge?.wind ?? d.mortar?.wind ?? d.shot?.wind ?? d.coal?.wind ?? d.drum?.wind ?? 0.5;
  return Math.max(4, sec(w * c.FOE_WIND * (f.elite === 'veloz' ? 0.8 : 1) / (f.stT < f.buffT ? c.DRUM_K : 1)));
};
// El aviso es ROJO (solo se esquiva): el golpe ROJO, el del Morterista (sus círculos) y la embestida de la Dama. El
// SALTO no lo corta.
export const isRed = (f: Foe) => !!(KINDS[f.kind].melee?.red || KINDS[f.kind].mortar) || (f.kind === 'dama' && (f.wn === 1 || f.wn === 2));
export { isPurple };
// El aviso que corre es un amago (el Fintero, antes del golpe de verdad)
export const isFeint = (f: Foe) => f.st === 'wind' && f.wn === 0 && !!KINDS[f.kind].melee?.feint;

export function spawnFoe(s: State, c: Cfg, kind: Kind, x: number, y: number, fiado = 0, reward = 0, elite: Afijo = ''): Foe {
  const d = KINDS[kind], mul = s.dir.hpMul * c.FOE_HP;
  const f: Foe = {
    id: s.nextId++, kind, x, y, vx: 0, vy: 0, r: d.r,
    hp: d.hp * mul, hpMax: d.hp * mul, post: d.post * (kind === 'colgada' ? 1 : Math.sqrt(mul)), postMax: 0, mat: d.mat, fiado,
    st: 'spawn', stT: s.t, dx: 1, dy: 0, tx: x, ty: y, stopT: 0, rotoT: 0,
    cd: s.t + sec(rndRange(s, 0.5, 1.4)), swingHit: 0, hitDone: false, armor: 0.15, openDmg: 0, born: s.t, reward, strafe: rnd(s) < 0.5 ? 1 : -1,
    blinkT: 0, wn: 0, fooled: -1, elite: '', link: -1, buffT: -1, inv: 0,
  };
  if (kind === 'dama') { // el jefe: su vida no crece por sala sino por acto
    f.hp = f.hpMax = c.BOSS_HP * c.FOE_HP * (1 + 0.5 * s.run.act), f.post = c.BOSS_POST * (1 + 0.25 * s.run.act);
    s.dir.boss = f.id, s.dir.phase = 1;
  }
  f.postMax = f.post;
  if (elite) makeElite(s, c, f, elite);
  // Mira hacia el héroe al aparecer (al Erizo le importa)
  { const dx = s.hero.x - x, dy = s.hero.y - y, d = Math.hypot(dx, dy) || 1; f.dx = dx / d, f.dy = dy / d; }
  s.foes.push(f);
  s.stats.seen[kind] = (s.stats.seen[kind] ?? 0) + 1;
  ev(s, 'spawn', { id: f.id, x, y, kind });
  return f;
}

// Un élite (GDD §7): más vida, postura y tamaño, el doble de material y un afijo
export function makeElite(s: State, c: Cfg, f: Foe, a: Afijo) {
  f.elite = a;
  f.hp = f.hpMax = f.hpMax * c.ELITE_HP, f.post = f.postMax = f.postMax * 1.5, f.r *= 1.15, f.mat *= 2;
  ev(s, 'elite', { id: f.id, x: f.x, y: f.y, afijo: a });
}
export const AFIJOS: Afijo[] = ['blindado', 'veloz', 'rencoroso', 'vinculo'];

// ¿El héroe está dentro del área de un golpe? (cono de `arc` grados o círculo)
export function inShape(f: Foe, hx: number, hy: number, hr: number, reach: number, arc: number) {
  const dx = hx - f.x, dy = hy - f.y, d = Math.hypot(dx, dy);
  if (d > reach + hr) return false;
  if (arc >= 360 || d < 0.01) return true;
  return (dx * f.dx + dy * f.dy) / d >= Math.cos((arc / 2) * Math.PI / 180) - hr / Math.max(d, hr);
}

// Hacia dónde caminar para llegar a (tx, ty) sin chocar de frente con un pilar: si la recta está tapada, prueba
// direcciones giradas y se queda con la primera que avanza libre.
export function steer(f: Foe, tx: number, ty: number): [number, number] {
  let dx = tx - f.x, dy = ty - f.y;
  const d = Math.hypot(dx, dy) || 1;
  dx /= d, dy /= d;
  if (segClear(f.x, f.y, tx, ty, f.r)) return [dx, dy];
  for (const a of [0.5, -0.5, 1, -1, 1.5, -1.5]) {
    const ca = Math.cos(a * f.strafe), sa = Math.sin(a * f.strafe), rx = dx * ca - dy * sa, ry = dx * sa + dy * ca;
    if (segClear(f.x, f.y, f.x + rx * 2, f.y + ry * 2, f.r)) return [rx, ry];
  }
  return [dx, dy];
}

function aimAt(f: Foe, x: number, y: number) {
  const dx = x - f.x, dy = y - f.y, d = Math.hypot(dx, dy) || 1;
  const turn = KINDS[f.kind].turn;
  if (turn) { turnTo(f, dx / d, dy / d, turn / HZ); return; }
  f.dx = dx / d, f.dy = dy / d;
}
// Gira la mirada hacia (ux, uy) como mucho `max` radianes
function turnTo(f: Foe, ux: number, uy: number, max: number) {
  const cur = Math.atan2(f.dy, f.dx), want = Math.atan2(uy, ux);
  let da = want - cur;
  while (da > Math.PI) da -= 2 * Math.PI;
  while (da < -Math.PI) da += 2 * Math.PI;
  const a = cur + Math.max(-max, Math.min(max, da));
  f.dx = Math.cos(a), f.dy = Math.sin(a);
}

// El Fuego Fatuo se va si lo perseguís (salto, golpe o agarre hacia él) mientras no se comprometió a atacar
function chased(s: State, f: Foe): boolean {
  const p = s.hero, e = s.t - p.actT, d = dist(f.x, f.y, p.x, p.y);
  if (p.act === A.JUMP) return p.take === f.id && e <= 4;
  if (p.act !== A.ATK && p.act !== A.GRAB) return false;
  if (e > 3 || d > 3.6 || d < 1e-6) return false;
  return ((f.x - p.x) * p.dx + (f.y - p.y) * p.dy) / d > 0.5;
}
function blink(s: State, c: Cfg, f: Foe) {
  const p = s.hero, x0 = f.x, y0 = f.y;
  const pts = SPAWN_PTS.filter(([x, y]) => { const d = dist(x, y, p.x, p.y); return d > 5 && d < 8.5 && !s.foes.some(o => o !== f && grounded(o) && dist(o.x, o.y, x, y) < 1.2); });
  const [x, y] = pts.length ? pts[Math.floor(rnd(s) * pts.length)] : [W - f.x, H - f.y];
  f.x = x, f.y = y, f.vx = f.vy = 0, f.blinkT = s.t + sec(c.BLINK_CD), f.cd = Math.max(f.cd, s.t + sec(0.5));
  if (p.act === A.JUMP && p.take === f.id) p.jlost = f.id;
  ev(s, 'blink', { id: f.id, x0, y0, x, y });
}
export const go = (f: Foe, st: Foe['st'], t: number) => { f.st = st, f.stT = t, f.hitDone = false; };

// El amago del Fintero: el primer aviso no pega; da un saltito de costado y avisa de nuevo, más corto. Si reaccionaste
// al amago soltando la GUARDIA (la ventana del parry se gastó al aire) o con el DESPEJE (que esquiva: hero.ts → shove),
// te lo comiste.
function feint(s: State, c: Cfg, f: Foe) {
  const p = s.hero, t = s.t, toH = dist(f.x, f.y, p.x, p.y) || 1, w0 = f.stT;
  const ux = (p.x - f.x) / toH, uy = (p.y - f.y) / toH;
  // Abrió la ventana del parry en el aviso, a menos de 0,35 s de que se resuelva (puede haberse cerrado ya)
  if (p.cls === 'alfil' && toH < 4 && p.parryT >= w0 && t - p.parryT <= sec(0.35)) fool(s, f, 'guardia');
  f.vx += -uy * f.strafe * 8, f.vy += ux * f.strafe * 8;
  f.wn = 1;
  go(f, 'wind', t);
  ev(s, 'feint', { id: f.id, x: f.x, y: f.y });
  void c;
}
// Te comiste el amago (una vez por amago: el que te hizo morder no cuenta dos veces)
export function fool(s: State, f: Foe, how: 'guardia' | 'despeje') {
  const p = s.hero;
  if (f.fooled === f.stT) return;
  f.fooled = f.stT;
  s.stats.feints++;
  ev(s, 'fooled', { x: p.x, y: p.y, id: f.id });
  note(s, 'b', '?', 'Te comiste el amago del Fintero', how === 'despeje'
    ? 'El primer aviso del Fintero es mentira: el DESPEJE no lo corta (lo esquiva) y queda recargando. Esperá el segundo, más corto.'
    : 'El primer aviso del Fintero es mentira: no sueltes la GUARDIA en el amago; esperá el segundo, más corto, y soltala ahí.');
}

function bloom(s: State, c: Cfg, f: Foe) {
  const d = KINDS.flor, mul = s.dir.hpMul * c.FOE_HP;
  f.kind = 'flor', f.r = d.r, f.hp = f.hpMax = d.hp * mul, f.post = f.postMax = d.post * Math.sqrt(mul), f.mat = d.mat;
  go(f, 'move', s.t);
  f.cd = s.t + sec(2); // recién florecida tarda en atacar (DD-35: se la puede esquivar)
  s.stats.blooms++;
  ev(s, 'bloom', { id: f.id, x: f.x, y: f.y });
  note(s, 'b', '??', 'Dejaste florecer un Brote', `Si no lo matás en ${c.BLOOM_T} s, el Brote florece en una Flor: el Contrincante cobra intereses.`);
}

function harden(s: State, f: Foe) {
  f.armor = Math.max(0.04, f.armor * 0.55);
  f.hp = Math.min(f.hpMax * 1.3, f.hp + 15);
  s.stats.windows++;
  ev(s, 'harden', { id: f.id, x: f.x, y: f.y });
  note(s, 'b', '??', 'El Caparazón se endureció', 'Después de atacar queda abierto un momento: si no lo castigás ahí, se blinda más.');
}

// Un paso de una pieza. Devuelve la velocidad deseada (m/s) para el movimiento común.
function think(s: State, c: Cfg, f: Foe): [number, number] {
  if (f.kind === 'dama') return thinkDama(s, c, f);
  const t = s.t, p = s.hero, d = KINDS[f.kind], el = t - f.stT;
  const spd = d.speed * c.FOE_SPEED * (f.elite === 'veloz' ? 1.35 : 1) * (t < f.buffT ? c.DRUM_K : 1);
  const toH = dist(f.x, f.y, p.x, p.y);
  switch (f.st) {
    case 'spawn':
      if (el >= 18) go(f, f.kind === 'colgada' ? 'flee' : 'move', t);
      return [0, 0];
    case 'roto':
      if (t >= f.rotoT) go(f, 'move', t), f.post = f.postMax, f.cd = t + sec(0.4);
      return [0, 0];
    case 'flee': {
      // Huye hacia el punto de la sala más lejos del héroe (entre las esquinas y los centros de los lados)
      let best: [number, number] = [f.x, f.y], bd = -1;
      for (const [x, y] of [[1.5, 1.5], [W - 1.5, 1.5], [1.5, H - 1.5], [W - 1.5, H - 1.5], [W / 2, 1.5], [W / 2, H - 1.5], [1.5, H / 2], [W - 1.5, H / 2]]) {
        const v = dist(x, y, p.x, p.y) - 0.4 * dist(x, y, f.x, f.y);
        if (v > bd) bd = v, best = [x, y];
      }
      const [sx, sy] = steer(f, best[0], best[1]);
      const v = Math.min(spd, 0.85 * (p.cls === 'alfil' ? c.RUN : c.C_RUN)); // el Alfil es lento: que se la pueda alcanzar
      return [sx * v, sy * v];
    }
    case 'held': case 'thrown': return [0, 0];
    case 'move': {
      if (f.kind === 'fatuo' && t >= f.blinkT && chased(s, f)) { blink(s, c, f); return [0, 0]; }
      if (d.turn) { const dx = p.x - f.x, dy = p.y - f.y, l = Math.hypot(dx, dy) || 1; turnTo(f, dx / l, dy / l, d.turn / HZ); }
      if (f.kind === 'brote') {
        if (t - f.born >= sec(c.BLOOM_T)) bloom(s, c, f);
        return [0, 0];
      }
      if (f.kind === 'tambor') { // detrás de la masa (del otro lado de sus piezas); redobla cada tanto
        if (t >= f.cd) { go(f, 'wind', t); f.cd = t + sec(d.drum!.every); return [0, 0]; }
        const mass = s.foes.filter(o => o !== f && grounded(o) && o.kind !== 'tambor' && o.kind !== 'brote' && dist(o.x, o.y, f.x, f.y) < 12);
        if (mass.length) {
          const cx = mass.reduce((a, o) => a + o.x, 0) / mass.length, cy = mass.reduce((a, o) => a + o.y, 0) / mass.length;
          const l = dist(cx, cy, p.x, p.y) || 1, gx = cx + (cx - p.x) / l * 2.5, gy = cy + (cy - p.y) / l * 2.5;
          if (dist(f.x, f.y, gx, gy) < 0.6) return [0, 0];
          const [sx, sy] = steer(f, Math.max(1, Math.min(W - 1, gx)), Math.max(1, Math.min(H - 1, gy)));
          return [sx * spd, sy * spd];
        }
      }
      if (f.kind === 'escudero') { // se pone entre vos y la pieza que protege, con el escudo adelante
        let w = s.foes.find(o => o.id === f.link && grounded(o));
        if (!w) {
          let best = -1e9;
          for (const o of s.foes) {
            if (o === f || !grounded(o) || o.kind === 'escudero' || o.kind === 'brote' || o.kind === 'colgada' || o.kind === 'enjambre') continue;
            const v = o.mat * 3 - dist(o.x, o.y, f.x, f.y) * 0.3;
            if (dist(o.x, o.y, f.x, f.y) < 12 && v > best) best = v, w = o;
          }
          f.link = w ? w.id : -1;
        }
        if (w && toH > d.melee!.range + p.r) {
          const l = dist(w.x, w.y, p.x, p.y) || 1, k = Math.min(l * 0.6, w.r + f.r + 0.6);
          const gx = w.x + (p.x - w.x) / l * k, gy = w.y + (p.y - w.y) / l * k;
          if (dist(f.x, f.y, gx, gy) < 0.3) return [0, 0];
          const [sx, sy] = steer(f, gx, gy);
          return [sx * spd * 1.2, sy * spd * 1.2];
        }
      }
      if (d.keep) { // a distancia: se aleja si estás cerca, se acerca si estás lejos y si no, rodea
        const [k0, k1] = d.keep, see = segClear(f.x, f.y, p.x, p.y, 0.1);
        const every = d.mortar ? d.mortar.every * (p.vx * p.vx + p.vy * p.vy < 0.2 ? 0.7 : 1) : d.coal ? d.coal.every : d.drum ? d.drum.every : d.shot!.every;
        if (t >= f.cd && (see || d.mortar || d.coal) && toH < k1 + 4) { aimAt(f, p.x, p.y); go(f, 'wind', t); f.cd = t + sec(every); return [0, 0]; }
        let [sx, sy] = steer(f, p.x, p.y);
        if (toH < k0) sx = -sx, sy = -sy;
        else if (toH <= k1 && see) { const ox = -sy * f.strafe, oy = sx * f.strafe; sx = ox * 0.6, sy = oy * 0.6; }
        return [sx * spd, sy * spd];
      }
      const m = d.melee, l = d.lunge;
      const range = (m?.range ?? l!.range) + p.r;
      if (toH <= range && t >= f.cd && (!l || segClear(f.x, f.y, p.x, p.y, 0.2)) && (!d.turn || inFront(f, p.x, p.y))) { aimAt(f, p.x, p.y); go(f, 'wind', t); f.wn = 0; return [0, 0]; }
      if (f.kind === 'enjambre' && toH < 3.5) { // el Enjambre te rodea: se acerca girando, cada bicho para su lado
        const ux = (p.x - f.x) / (toH || 1), uy = (p.y - f.y) / (toH || 1), k = toH < range * 0.8 ? 0 : 0.6;
        return [(ux * k - uy * f.strafe * 0.8) * spd, (uy * k + ux * f.strafe * 0.8) * spd];
      }
      if (m && toH < range * 0.7) return [0, 0];
      const [sx, sy] = steer(f, p.x, p.y);
      return [sx * spd, sy * spd];
    }
    case 'wind': {
      const wf = windF(c, f);
      if (el < wf * 0.6) aimAt(f, p.x, p.y);
      // Después del amago, el Fintero entra: se cierra sobre vos en el aviso corto (retroceder no alcanza)
      if (f.wn === 1 && d.melee?.feint && el < wf && toH > d.melee.reach * 0.6 + p.r) return [(p.x - f.x) / toH * 16, (p.y - f.y) / toH * 16];
      if (el >= wf && isFeint(f)) { feint(s, c, f); return [0, 0]; }
      if (el >= wf) {
        go(f, 'act', t);
        if (d.mortar) { // el círculo cae donde está parado el héroe al disparar
          const m = d.mortar;
          s.shells.push({ x: p.x, y: p.y, r: m.r, t0: t, land: t + sec(m.fly), dmg: m.dmg, owner: f.id });
          ev(s, 'shell', { id: f.id, x: p.x, y: p.y });
          go(f, 'rec', t);
        } else if (d.coal) { // la brasa: no te apunta a vos sino al lugar adonde ibas (o al lado): te quita espacio
          const k = d.coal, sp = Math.hypot(p.vx, p.vy);
          let [ux, uy] = sp > 0.5 ? [p.vx / sp, p.vy / sp] : [-(p.y - f.y) / (toH || 1) * f.strafe, (p.x - f.x) / (toH || 1) * f.strafe];
          let tx = p.x + ux * 2.4, ty = p.y + uy * 2.4;
          if (tx < 1 || ty < 1 || tx > W - 1 || ty > H - 1) [ux, uy] = [-ux, -uy], tx = p.x + ux * 2.4, ty = p.y + uy * 2.4;
          tx = Math.max(1, Math.min(W - 1, tx)), ty = Math.max(1, Math.min(H - 1, ty));
          s.shells.push({ x: tx, y: ty, r: k.r, t0: t, land: t + sec(k.fly), dmg: 0, owner: f.id, src: 'fuego', fire: true });
          ev(s, 'coal', { id: f.id, x: f.x, y: f.y, tx, ty });
          f.strafe = -f.strafe;
          go(f, 'rec', t);
        } else if (d.drum) { // el redoble: potencia a las de alrededor
          let n = 0;
          for (const o of s.foes) if (o !== f && active(o) && o.kind !== 'brote' && dist(o.x, o.y, f.x, f.y) <= c.DRUM_R) o.buffT = t + sec(c.DRUM_T), n++;
          ev(s, 'drum', { id: f.id, x: f.x, y: f.y, r: c.DRUM_R, n });
          if (n && !s.notes.some(x => x.room === s.dir.room && x.txt.startsWith('El Tambor'))) note(s, 'n', '', 'El Tambor marca el paso: sus piezas van más rápido y pegan más');
          go(f, 'rec', t);
        } else if (d.shot) { // apunta a donde vas a estar
          const sh = d.shot, tt = toH / sh.speed, ax = p.x + p.vx * tt, ay = p.y + p.vy * tt;
          aimAt(f, ax, ay);
          s.bolts.push({ x: f.x + f.dx * 0.5, y: f.y + f.dy * 0.5, vx: f.dx * sh.speed, vy: f.dy * sh.speed, dmg: sh.dmg, owner: f.id, refl: false, born: t });
          ev(s, 'shot', { id: f.id, x: f.x, y: f.y });
          go(f, 'rec', t);
        }
      }
      return [0, 0];
    }
    case 'act': {
      if (d.melee) {
        const m = d.melee;
        if (!f.hitDone && inShape(f, p.x, p.y, p.r, m.reach, m.arc)) {
          f.hitDone = true;
          attackHero(s, c, f, m.dmg, m.red, f.x, f.y, f.kind, true);
        }
        if (f.st === 'act' && el >= sec(m.act)) {
          if (f.kind === 'caparazon') go(f, 'open', t), f.openDmg = 0, ev(s, 'open', { id: f.id });
          else if (m.chain && f.wn < m.chain && toH <= m.reach + p.r + 0.8) { // el Verdugo encadena otro hachazo
            f.wn++, aimAt(f, p.x, p.y), go(f, 'wind', t);
            ev(s, 'chain', { id: f.id, x: f.x, y: f.y });
          } else go(f, 'rec', t);
        }
        return [0, 0];
      }
      if (d.lunge) {
        const l = d.lunge, v = l.len / l.act;
        if (!f.hitDone && dist(f.x, f.y, p.x, p.y) < f.r + p.r + 0.15) {
          f.hitDone = true;
          attackHero(s, c, f, l.dmg, false, f.x - f.dx, f.y - f.dy, 'sabueso', true);
        }
        if (f.st === 'act' && el >= sec(l.act)) go(f, 'rec', t);
        return f.st === 'act' ? [f.dx * v, f.dy * v] : [0, 0];
      }
      go(f, 'rec', t);
      return [0, 0];
    }
    case 'rec': {
      const rec = d.melee?.rec ?? d.lunge?.rec ?? 0.4;
      if (el >= sec(rec)) go(f, 'move', t), f.cd = Math.max(f.cd, t + sec(d.melee?.cd ?? d.lunge?.cd ?? 0));
      return [0, 0];
    }
    case 'open':
      if (el >= sec(c.OPEN_T)) {
        if (f.openDmg < 12 && toH < 8) harden(s, f);
        go(f, 'move', t), f.cd = t + sec(0.6);
      }
      return [0, 0];
  }
  return [0, 0];
}

export function stepFoes(s: State, c: Cfg) {
  const t = s.t, p = s.hero;
  for (const f of s.foes) {
    if (f.st === 'held') { if (p.grab !== f.id) f.st = 'rec', f.stT = t; else continue; }
    if (f.st === 'thrown') { stepThrown(s, c, f); continue; }
    if (!alive(f) || t < f.stopT) continue;
    // La pieza colgada se escapa
    if (f.kind === 'colgada' && s.dir.blunder?.id === f.id && t >= s.dir.blunder.until) {
      f.st = 'dead', f.stT = t;
      s.dir.blunder = null, s.dir.blunderCd = t + sec(c.BLUNDER_CD);
      ev(s, 'escape', { x: f.x, y: f.y });
      note(s, 'b', '?', 'Se escapó la pieza colgada', p.cls === 'caballo' ? 'Cuando el Contrincante se confía, hay que ir a buscarla: saltá de presa en presa hasta ella.' : 'Cuando el Contrincante se confía, hay que ir a buscarla: abrite paso con el DESPEJE y la DIAGONAL.');
      continue;
    }
    if (f.elite === 'vinculo' && !s.foes.some(o => o.id === f.link && active(o))) { // Vínculo: su pareja es la más cercana
      let nd = 9, o2: Foe | null = null;
      for (const o of s.foes) if (o !== f && active(o) && !o.elite && o.kind !== 'colgada') { const v = dist(o.x, o.y, f.x, f.y); if (v < nd) nd = v, o2 = o; }
      f.link = o2 ? o2.id : -1;
    }
    const [tvx, tvy] = think(s, c, f);
    if (!alive(f)) continue;
    const charging = f.kind === 'dama' && f.st === 'act' && (f.wn === 1 || f.wn === 2);
    const lunging = f.st === 'act' && (!!KINDS[f.kind].lunge || charging);
    if (lunging) f.vx = tvx, f.vy = tvy;
    else { // aceleración hacia la velocidad deseada (los empujones se frenan)
      // el Fintero entra de golpe en el aviso de verdad (con 10 llegaba tarde y el golpe salía después del aviso)
      const k = f.st === 'roto' || f.st === 'rec' ? 6 : f.st === 'wind' && f.wn > 0 && KINDS[f.kind].melee?.feint ? 30 : 10;
      f.vx += (tvx - f.vx) * Math.min(1, k / HZ), f.vy += (tvy - f.vy) * Math.min(1, k / HZ);
    }
    f.x += f.vx / HZ, f.y += f.vy / HZ;
    if (pushOut(f, f.r) && lunging && !charging) go(f, 'rec', t);
  }
  // Separación entre piezas y con el héroe (repartida por masa; el héroe que se desliza, derriba o vuela las atraviesa)
  const live = s.foes.filter(grounded);
  for (let i = 0; i < live.length; i++) {
    const a = live[i];
    for (let j = i + 1; j < live.length; j++) {
      const b = live[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = a.r + b.r;
      if (d >= m || d < 1e-6) continue;
      const o = (m - d) / d, ma = MASS[a.kind], mb = MASS[b.kind], wa = mb / (ma + mb), wb = ma / (ma + mb);
      a.x -= dx * o * wa, a.y -= dy * o * wa, b.x += dx * o * wb, b.y += dy * o * wb;
    }
    if (p.act !== A.DIAG && p.act !== A.TAKE && p.act !== A.COUNTER && p.act !== A.ULT && !(p.act === A.JUMP && t - p.actT < sec(c.JUMP_T))) {
      const dx = p.x - a.x, dy = p.y - a.y, d = Math.hypot(dx, dy), m = a.r + p.r;
      if (d < m && d > 1e-6) {
        const o = (m - d) / d, ma = MASS[a.kind], wa = 1 / (ma + 1), wp = ma / (ma + 1);
        a.x -= dx * o * wa, a.y -= dy * o * wa, p.x += dx * o * wp, p.y += dy * o * wp;
      }
    }
  }
  for (const f of live) pushOut(f, f.r);
  pushOut(p, p.r); // el empujón de una pieza contra la pared no saca al héroe de la sala
  // Las muertas se quitan al segundo (el render las desvanece)
  s.foes = s.foes.filter(f => alive(f) || t - f.stT < HZ);
}

// Una pieza lanzada por el Caballo (o desviada por el Alfil): vuela hasta chocar con otra (las dos se golpean, según la
// masa de la lanzada), con una pared (se estampa) o hasta frenarse
const thrownBy = (s: State, c: Cfg): [string, number] => s.hero.cls === 'alfil' ? ['desvio', c.DESVIO_DMG] : ['lanzamiento', c.THROW_DMG];
function stepThrown(s: State, c: Cfg, f: Foe) {
  const t = s.t, [src, base] = thrownBy(s, c);
  f.x += f.vx / HZ, f.y += f.vy / HZ;
  const v = Math.hypot(f.vx, f.vy);
  for (const o of s.foes) {
    if (o === f || !grounded(o) || dist(o.x, o.y, f.x, f.y) > o.r + f.r) continue;
    const k = Math.min(1.5, 0.6 + 0.4 * MASS[f.kind]), dmg = base * k, ux = f.vx / (v || 1), uy = f.vy / (v || 1);
    s.stats.throwHits++;
    ev(s, 'impact', { x: o.x, y: o.y, id: o.id, by: f.id });
    const killedO = hitFoe(s, c, o, dmg, 26, src, ux * 6, uy * 6, 8, [f.x - ux, f.y - uy]);
    f.vx *= -0.2, f.vy *= -0.2;
    const killedF = hitFoe(s, c, f, dmg * 0.7, 26, src);
    feed(s, c, c.FEED_BIG, 3);
    note(s, 'b', killedO || killedF ? '!!' : '!', `${src === 'desvio' ? 'Desviaste' : 'Lanzaste'} un ${NAME[f.kind]} contra un ${NAME[o.kind]}`);
    landThrown(s, c, f);
    return;
  }
  if (pushOut(f, f.r)) { slamThrown(s, c, f); return; } // contra la pared o un pilar: se estampa
  if (t - f.stT > sec(0.75)) f.vx *= 0.3, f.vy *= 0.3, landThrown(s, c, f);
}
// Se estampa contra la pared o un pilar (también si se la lanzó pegada a la pared: caballo.ts → throwIt)
export function slamThrown(s: State, c: Cfg, f: Foe) {
  const [src, base] = thrownBy(s, c);
  ev(s, 'slam', { x: f.x, y: f.y, id: f.id });
  s.stats.throwHits++;
  hitFoe(s, c, f, base * 0.6, 20, src);
  feed(s, c, c.FEED_BIG * 0.5, 1);
  f.vx = f.vy = 0;
  landThrown(s, c, f);
}
// Cae y sigue (un instante de golpe, sin quedar aturdida: si no, lanzar en cadena trababa la sala) o ROTA si el
// choque le acabó la postura
function landThrown(s: State, c: Cfg, f: Foe) {
  if (f.st !== 'thrown') return;
  f.st = 'move', f.stT = s.t, f.stopT = s.t + 10, f.cd = Math.max(f.cd, s.t + sec(0.5));
  if (f.post <= 0 && f.kind !== 'colgada') breakFoe(s, c, f);
}

// Morteros y tiros
export function stepShots(s: State, c: Cfg) {
  const t = s.t, p = s.hero;
  s.shells = s.shells.filter(sh => {
    if (t < sh.land) return true;
    if (sh.fire) { // la brasa del Brasero: deja fuego (hasta 4 por Brasero: el más viejo se apaga)
      const mine = s.fires.filter(fi => fi.owner === sh.owner);
      if (mine.length >= 4) s.fires.splice(s.fires.indexOf(mine[0]), 1);
      if (s.foes.some(f => f.id === sh.owner && alive(f))) s.fires.push({ x: sh.x, y: sh.y, r: sh.r, t0: t, until: t + sec(c.FIRE_T), owner: sh.owner });
      ev(s, 'fire', { x: sh.x, y: sh.y, r: sh.r });
      return false;
    }
    ev(s, 'boom', { x: sh.x, y: sh.y, r: sh.r });
    if (dist(sh.x, sh.y, p.x, p.y) < sh.r + p.r * 0.5) attackHero(s, c, null, sh.dmg, true, sh.x, sh.y, sh.src ?? 'mortero', false);
    for (const f of s.foes) {
      if (!grounded(f) || dist(sh.x, sh.y, f.x, f.y) > sh.r + f.r * 0.5) continue;
      const nx = f.x - sh.x, ny = f.y - sh.y, l = Math.hypot(nx, ny) || 1;
      if (hitFoe(s, c, f, sh.dmg * 0.6 * s.dir.dmgMul, 10, 'mortero', nx / l * 4, ny / l * 4)) note(s, 'b', '!!', `Un mortero mató a su ${NAME[f.kind]}`);
    }
    return false;
  });
  s.bolts = s.bolts.filter(b => {
    b.x += b.vx / HZ, b.y += b.vy / HZ;
    if (b.x < 0 || b.y < 0 || b.x > W || b.y > H || !segClear(b.x - b.vx / HZ, b.y - b.vy / HZ, b.x, b.y)) { ev(s, 'fizz', { x: b.x, y: b.y }); return false; }
    if (!b.refl) {
      if (dist(b.x, b.y, p.x, p.y) > p.r + 0.3) return true;
      const owner = s.foes.find(f => f.id === b.owner) ?? null;
      const r = attackHero(s, c, owner, b.dmg, false, b.x - b.vx * 0.05, b.y - b.vy * 0.05, 'tiro', false);
      if (r === 'dodge' || r === 'none') return true;
      if (r === 'perfect') { // vuelve hacia el que lo tiró, más rápido
        const tx = owner && active(owner) ? owner.x : b.x - b.vx, ty = owner && active(owner) ? owner.y : b.y - b.vy;
        const dx = tx - b.x, dy = ty - b.y, l = Math.hypot(dx, dy) || 1, v = Math.hypot(b.vx, b.vy) * 1.5;
        b.vx = dx / l * v, b.vy = dy / l * v, b.refl = true;
        ev(s, 'reflect', { x: b.x, y: b.y });
        return true;
      }
      return false;
    }
    for (const f of s.foes) {
      if (!grounded(f) || dist(b.x, b.y, f.x, f.y) > f.r + 0.3) continue;
      const v = Math.hypot(b.vx, b.vy) || 1;
      if (hitFoe(s, c, f, 30, 40, 'reflejo', b.vx / v * 5, b.vy / v * 5, 6, [b.x - b.vx / v, b.y - b.vy / v])) note(s, 'b', '!!', `El tiro devuelto mató a un ${NAME[f.kind]}`);
      return false;
    }
    return true;
  });
}

// Para el derribo de una pieza pesada sin romper: la rompe en vez de matarla
export const heavy = (f: Foe) => MASS[f.kind] >= 3 && f.kind !== 'brote';

// El fuego del Brasero: quema poco (FIRE_DPS, FUEGO) al que está adentro; en el aire (el SALTO) o invulnerable, no.
// Quita lugar, no vida: sin aturdir ni empujar. Se anota una vez por fuego.
export function stepFires(s: State, c: Cfg) {
  const t = s.t, p = s.hero;
  if (s.fires.length) s.fires = s.fires.filter(fi => t < fi.until);
  if (s.over || p.act === A.JUMP || t < p.invT) return;
  const fi = s.fires.find(f => dist(f.x, f.y, p.x, p.y) < f.r + p.r * 0.3);
  if (!fi) return;
  const d = c.FIRE_DPS / HZ * takeMul(s, c, 'fuego');
  p.hp -= d, s.stats.taken += d, s.stats.hurtBy.fuego = (s.stats.hurtBy.fuego ?? 0) + d;
  const last = s.dir.dmgLog[s.dir.dmgLog.length - 1];
  if (last && t - last[0] < 15) last[1] += d; else s.dir.dmgLog.push([t, d]);
  if (t % 20 === 0) ev(s, 'burn', { x: p.x, y: p.y });
  if (!fi.noted) {
    fi.noted = true;
    note(s, 'b', '?', 'Te quemaste en el fuego del Brasero', 'El fuego no te busca: te quita lugar. Matá al Brasero y se apaga todo lo suyo.', c.FIRE_DPS);
  }
  if (p.hp <= 0) {
    p.hp = 0, s.over = 'dead', s.overT = t;
    ev(s, 'dead', { x: p.x, y: p.y });
  }
}
export { kill };
