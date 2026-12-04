// Las piezas de nivel 0 (GDD §4.1): cada una castiga un hábito. Estados: spawn → move → wind (aviso, la dirección
// sigue al héroe el 60 % y se traba) → act → rec (el Caparazón: open) → move; roto (postura en cero) y flee (la
// pieza colgada). Los morteros (círculos ROJOS) y los tiros (BLANCOS, predictivos) viven en s.shells y s.bolts.
import type { Cfg } from './params.ts';
import { A, HZ, sec, ev, type State, type Foe, type Kind } from './state.ts';
import { pushOut, segClear, W, H } from './arena.ts';
import { MASS, NAME, active, alive, attackHero, hitFoe, kill, note, dist } from './combat.ts';
import { rnd, rndRange } from './rng.ts';

type Melee = { range: number, wind: number, act: number, rec: number, dmg: number, reach: number, arc: number, red: boolean, cd: number };
type Lunge = { range: number, wind: number, act: number, rec: number, dmg: number, len: number, cd: number };
export type KindDef = {
  hp: number, post: number, r: number, speed: number, mat: number,
  melee?: Melee, lunge?: Lunge, keep?: [number, number],
  mortar?: { every: number, wind: number, fly: number, r: number, dmg: number },
  shot?: { every: number, wind: number, speed: number, dmg: number },
};
export const KINDS: Record<Kind, KindDef> = {
  peon: { hp: 30, post: 30, r: 0.4, speed: 2.4, mat: 1, melee: { range: 1.6, wind: 0.6, act: 0.12, rec: 0.8, dmg: 10, reach: 1.8, arc: 70, red: false, cd: 0.5 } },
  sabueso: { hp: 25, post: 20, r: 0.42, speed: 6.2, mat: 2, lunge: { range: 4.2, wind: 0.45, act: 0.24, rec: 0.8, dmg: 12, len: 4.4, cd: 1 } },
  morterista: { hp: 35, post: 25, r: 0.5, speed: 1.6, mat: 3, keep: [7, 11], mortar: { every: 2.6, wind: 0.35, fly: 1.1, r: 1.6, dmg: 18 } },
  brote: { hp: 15, post: 10, r: 0.35, speed: 0, mat: 1 },
  flor: { hp: 80, post: 60, r: 0.7, speed: 1.3, mat: 3, melee: { range: 2.2, wind: 0.9, act: 0.15, rec: 1, dmg: 20, reach: 2.6, arc: 360, red: true, cd: 1.2 } },
  caparazon: { hp: 60, post: 40, r: 0.62, speed: 1.8, mat: 3, melee: { range: 1.9, wind: 0.8, act: 0.12, rec: 0.25, dmg: 16, reach: 2.2, arc: 80, red: false, cd: 0.8 } },
  tirador: { hp: 25, post: 20, r: 0.4, speed: 2.6, mat: 2, keep: [6, 9], shot: { every: 2.2, wind: 0.5, speed: 11, dmg: 10 } },
  colgada: { hp: 40, post: 999, r: 0.45, speed: 4.3, mat: 0 },
};
// El aviso de una pieza (para el render y el bot): cuántos cuadros dura su preparación
export const windF = (c: Cfg, f: Foe) => {
  const d = KINDS[f.kind], w = d.melee?.wind ?? d.lunge?.wind ?? d.mortar?.wind ?? d.shot?.wind ?? 0.5;
  return Math.max(4, sec(w * c.FOE_WIND));
};
export const isRed = (f: Foe) => !!KINDS[f.kind].melee?.red;

export function spawnFoe(s: State, c: Cfg, kind: Kind, x: number, y: number, fiado = 0, reward = 0): Foe {
  const d = KINDS[kind], mul = s.dir.hpMul * c.FOE_HP;
  const f: Foe = {
    id: s.nextId++, kind, x, y, vx: 0, vy: 0, r: d.r,
    hp: d.hp * mul, hpMax: d.hp * mul, post: d.post * (kind === 'colgada' ? 1 : Math.sqrt(mul)), postMax: 0, mat: d.mat, fiado,
    st: 'spawn', stT: s.t, dx: 1, dy: 0, tx: x, ty: y, stopT: 0, rotoT: 0,
    cd: s.t + sec(rndRange(s, 0.5, 1.4)), swingHit: 0, hitDone: false, armor: 0.15, openDmg: 0, born: s.t, reward, strafe: rnd(s) < 0.5 ? 1 : -1,
  };
  f.postMax = f.post;
  s.foes.push(f);
  ev(s, 'spawn', { id: f.id, x, y, kind });
  return f;
}

// ¿El héroe está dentro del área de un golpe? (cono de `arc` grados o círculo)
export function inShape(f: Foe, hx: number, hy: number, hr: number, reach: number, arc: number) {
  const dx = hx - f.x, dy = hy - f.y, d = Math.hypot(dx, dy);
  if (d > reach + hr) return false;
  if (arc >= 360 || d < 0.01) return true;
  return (dx * f.dx + dy * f.dy) / d >= Math.cos((arc / 2) * Math.PI / 180) - hr / Math.max(d, hr);
}

// Hacia dónde caminar para llegar a (tx, ty) sin chocar de frente con un pilar: si la recta está tapada, prueba
// direcciones giradas y se queda con la primera que avanza libre.
function steer(f: Foe, tx: number, ty: number): [number, number] {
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
  f.dx = dx / d, f.dy = dy / d;
}
const go = (f: Foe, st: Foe['st'], t: number) => { f.st = st, f.stT = t, f.hitDone = false; };

function bloom(s: State, c: Cfg, f: Foe) {
  const d = KINDS.flor, mul = s.dir.hpMul * c.FOE_HP;
  f.kind = 'flor', f.r = d.r, f.hp = f.hpMax = d.hp * mul, f.post = f.postMax = d.post * Math.sqrt(mul), f.mat = d.mat;
  go(f, 'move', s.t);
  f.cd = s.t + sec(0.8);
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
  const t = s.t, p = s.hero, d = KINDS[f.kind], el = t - f.stT, spd = d.speed * c.FOE_SPEED;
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
      return [sx * spd, sy * spd];
    }
    case 'move': {
      if (f.kind === 'brote') {
        if (t - f.born >= sec(c.BLOOM_T)) bloom(s, c, f);
        return [0, 0];
      }
      if (d.keep) { // a distancia: se aleja si estás cerca, se acerca si estás lejos y si no, rodea
        const [k0, k1] = d.keep, see = segClear(f.x, f.y, p.x, p.y, 0.1);
        const every = d.mortar ? d.mortar.every * (p.vx * p.vx + p.vy * p.vy < 0.2 ? 0.7 : 1) : d.shot!.every;
        if (t >= f.cd && (see || d.mortar) && toH < k1 + 4) { aimAt(f, p.x, p.y); go(f, 'wind', t); f.cd = t + sec(every); return [0, 0]; }
        let [sx, sy] = steer(f, p.x, p.y);
        if (toH < k0) sx = -sx, sy = -sy;
        else if (toH <= k1 && see) { const ox = -sy * f.strafe, oy = sx * f.strafe; sx = ox * 0.6, sy = oy * 0.6; }
        return [sx * spd, sy * spd];
      }
      const m = d.melee, l = d.lunge;
      const range = (m?.range ?? l!.range) + p.r;
      if (toH <= range && t >= f.cd && (!l || segClear(f.x, f.y, p.x, p.y, 0.2))) { aimAt(f, p.x, p.y); go(f, 'wind', t); return [0, 0]; }
      if (m && toH < range * 0.7) return [0, 0];
      const [sx, sy] = steer(f, p.x, p.y);
      return [sx * spd, sy * spd];
    }
    case 'wind': {
      const wf = windF(c, f);
      if (el < wf * 0.6) aimAt(f, p.x, p.y);
      if (el >= wf) {
        go(f, 'act', t);
        if (d.mortar) { // el círculo cae donde está parado el héroe al disparar
          const m = d.mortar;
          s.shells.push({ x: p.x, y: p.y, r: m.r, t0: t, land: t + sec(m.fly), dmg: m.dmg, owner: f.id });
          ev(s, 'shell', { id: f.id, x: p.x, y: p.y });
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
          else go(f, 'rec', t);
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
    if (!alive(f) || t < f.stopT) continue;
    // La pieza colgada se escapa
    if (f.kind === 'colgada' && s.dir.blunder?.id === f.id && t >= s.dir.blunder.until) {
      f.st = 'dead', f.stT = t;
      s.dir.blunder = null, s.dir.blunderCd = t + sec(c.BLUNDER_CD);
      ev(s, 'escape', { x: f.x, y: f.y });
      note(s, 'b', '?', 'Se escapó la pieza colgada', 'Cuando el Contrincante se confía, hay que ir a buscarla: cruzá la pelea con PASO.');
      continue;
    }
    const [tvx, tvy] = think(s, c, f);
    if (!alive(f)) continue;
    const lunging = f.st === 'act' && !!KINDS[f.kind].lunge;
    if (lunging) f.vx = tvx, f.vy = tvy;
    else { // aceleración hacia la velocidad deseada (los empujones se frenan)
      const k = f.st === 'roto' || f.st === 'rec' ? 6 : 10;
      f.vx += (tvx - f.vx) * Math.min(1, k / HZ), f.vy += (tvy - f.vy) * Math.min(1, k / HZ);
    }
    f.x += f.vx / HZ, f.y += f.vy / HZ;
    if (pushOut(f, f.r) && lunging) go(f, 'rec', t);
  }
  // Separación entre piezas y con el héroe (repartida por masa; el héroe que esquiva o derriba las atraviesa)
  const live = s.foes.filter(active);
  for (let i = 0; i < live.length; i++) {
    const a = live[i];
    for (let j = i + 1; j < live.length; j++) {
      const b = live[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = a.r + b.r;
      if (d >= m || d < 1e-6) continue;
      const o = (m - d) / d, ma = MASS[a.kind], mb = MASS[b.kind], wa = mb / (ma + mb), wb = ma / (ma + mb);
      a.x -= dx * o * wa, a.y -= dy * o * wa, b.x += dx * o * wb, b.y += dy * o * wb;
    }
    if (p.act !== A.DODGE && p.act !== A.TAKE && p.act !== A.COUNTER) {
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

// Morteros y tiros
export function stepShots(s: State, c: Cfg) {
  const t = s.t, p = s.hero;
  s.shells = s.shells.filter(sh => {
    if (t < sh.land) return true;
    ev(s, 'boom', { x: sh.x, y: sh.y, r: sh.r });
    if (dist(sh.x, sh.y, p.x, p.y) < sh.r + p.r * 0.5) attackHero(s, c, null, sh.dmg, true, sh.x, sh.y, 'mortero', false);
    for (const f of s.foes) {
      if (!active(f) || dist(sh.x, sh.y, f.x, f.y) > sh.r + f.r * 0.5) continue;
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
      if (!active(f) || dist(b.x, b.y, f.x, f.y) > f.r + 0.3) continue;
      const v = Math.hypot(b.vx, b.vy) || 1;
      if (hitFoe(s, c, f, 30, 40, 'reflejo', b.vx / v * 5, b.vy / v * 5, 6)) note(s, 'b', '!!', `El tiro devuelto mató a un ${NAME[f.kind]}`);
      return false;
    }
    return true;
  });
}

// Para el derribo de una pieza pesada sin romper: la rompe en vez de matarla
export const heavy = (f: Foe) => MASS[f.kind] >= 3 && f.kind !== 'brote';
export { kill };
