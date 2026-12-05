// La Dama de las Criptas: el jefe del Acto 1 (GDD §9, DD-40). Toma examen del acto con los tres colores del idioma,
// en tres fases por vida (66 % y 33 %):
// APERTURA — barrido BLANCO de cerca (se para, o se le salta encima) y embestida ROJA en línea desde lejos (se sale de
// costado; el DESPEJE la corta si la agarra cerca).
// MEDIO JUEGO — la embestida rebota (otra, con aviso corto) y el Contrincante juega piezas del acto.
// FINAL — suma el agarre MORADO (pegale mientras avisa) y más piezas, incluidas las contras de tu clase.
// Al cambiar de fase enroca: quieta e invulnerable un momento. ROTA, el DERRIBO o el DESGARRO le sacan BOSS_TAKE de
// la vida (combat.ts → finish); cuando cae, sus piezas se rinden (combat.ts → kill). f.wn dice qué ataque va: 0 el
// barrido, 1 la embestida, 2 el rebote, 3 el agarre. La embestida termina en (f.tx, f.ty).
import type { Cfg } from './params.ts';
import { HZ, sec, ev, type State, type Foe } from './state.ts';
import { segClear, W, H } from './arena.ts';
import { attackHero, dist, note } from './combat.ts';
import { inShape, windF, steer, go, KINDS } from './foes.ts';
import { rnd } from './rng.ts';

export const DAMA = {
  charge: { wind: 1, wind2: 0.55, v: 15, dmg: 24, rec: 1.3, max: 16 },
  grab: { wind: 0.7, act: 0.15, rec: 0.9, dmg: 16, reach: 2.4, arc: 120 },
};
export const phaseOf = (f: Foe) => f.hp > f.hpMax * 0.66 ? 1 : f.hp > f.hpMax * 0.33 ? 2 : 3;
export const charging = (f: Foe) => f.kind === 'dama' && (f.wn === 1 || f.wn === 2) && (f.st === 'wind' || f.st === 'act');

// Dónde termina una embestida desde (x, y) hacia (dx, dy): antes de la pared o de un pilar, hasta DAMA.charge.max m
export function chargeEnd(x: number, y: number, dx: number, dy: number, r: number): [number, number] {
  let k = 0;
  while (k < DAMA.charge.max) {
    const nk = k + 0.25, nx = x + dx * nk, ny = y + dy * nk;
    if (nx < r || ny < r || nx > W - r || ny > H - r || !segClear(x + dx * k, y + dy * k, nx, ny, r)) break;
    k = nk;
  }
  return [x + dx * k, y + dy * k];
}

// Enroca: cambia de fase, se queda quieta e invulnerable y el Contrincante recibe material para jugar piezas del acto
function phaseUp(s: State, c: Cfg, f: Foe, ph: number) {
  const d = s.dir, t = s.t;
  d.phase = ph;
  go(f, 'rec', t);
  f.wn = 0, f.hitDone = true, f.vx = f.vy = 0, f.inv = t + sec(1.5), f.stopT = t + sec(1.2);
  const add = Math.round((ph === 2 ? 8 : 12) * Math.pow(c.BANK_G, d.room));
  d.bank += add, d.bankMax += add, d.table = Math.max(d.table, ph === 2 ? 8 : 12), d.nextRefill = t + sec(0.8);
  ev(s, 'phase', { x: f.x, y: f.y, ph });
  ev(s, 'slow', { d: 0.4 });
  note(s, 'n', '', ph === 2 ? 'La Dama enroca: MEDIO JUEGO (la embestida rebota y entran piezas)' : 'La Dama enroca: FINAL (agarre MORADO y entran tus contras)');
}

export function thinkDama(s: State, c: Cfg, f: Foe): [number, number] {
  const t = s.t, p = s.hero, el = t - f.stT, toH = dist(f.x, f.y, p.x, p.y), ph = s.dir.phase, m = KINDS.dama.melee!;
  const buff = t < f.buffT ? c.DRUM_K : 1, spd = KINDS.dama.speed * c.FOE_SPEED * (ph >= 3 ? 1.2 : 1) * buff;
  const want = phaseOf(f);
  if (want > ph && f.st !== 'roto' && f.st !== 'spawn') { phaseUp(s, c, f, want); return [0, 0]; }
  const aim = () => { const dx = p.x - f.x, dy = p.y - f.y, l = Math.hypot(dx, dy) || 1; f.dx = dx / l, f.dy = dy / l; };
  const line = () => { [f.tx, f.ty] = chargeEnd(f.x, f.y, f.dx, f.dy, f.r); };
  switch (f.st) {
    case 'spawn':
      if (el >= 40) go(f, 'move', t), f.cd = t + sec(1);
      return [0, 0];
    case 'roto':
      if (t >= f.rotoT) go(f, 'move', t), f.post = f.postMax, f.cd = t + sec(0.5);
      return [0, 0];
    case 'move': {
      aim();
      if (t >= f.cd) {
        if (toH <= m.range + p.r) { f.wn = ph >= 3 && rnd(s) < 0.45 ? 3 : 0; go(f, 'wind', t); return [0, 0]; }
        if (toH > 4 && segClear(f.x, f.y, p.x, p.y, 0.4)) { f.wn = 1; line(); go(f, 'wind', t); return [0, 0]; }
      }
      if (toH < 2.4) return [0, 0];
      const [sx, sy] = steer(f, p.x, p.y);
      return [sx * spd, sy * spd];
    }
    case 'wind': {
      const wf = windF(c, f);
      if (f.wn === 0 || f.wn === 3) { if (el < wf * 0.6) aim(); }
      else if (el < wf * 0.5) { aim(); line(); } // la línea sigue al héroe la mitad del aviso y se traba
      if (el >= wf) go(f, 'act', t);
      return [0, 0];
    }
    case 'act': {
      if (f.wn === 0 || f.wn === 3) {
        const a = f.wn === 3 ? DAMA.grab : m;
        if (!f.hitDone && inShape(f, p.x, p.y, p.r, a.reach, a.arc)) { f.hitDone = true; attackHero(s, c, f, a.dmg, false, f.x, f.y, 'dama', true); }
        if (f.st === 'act' && el >= sec(a.act)) go(f, 'rec', t);
        return [0, 0];
      }
      // La embestida: en línea hasta (tx, ty); pega una vez al pasar
      const v = DAMA.charge.v * buff;
      if (!f.hitDone && toH < f.r + p.r + 0.2) { f.hitDone = true; attackHero(s, c, f, DAMA.charge.dmg, true, f.x - f.dx, f.y - f.dy, 'dama', false); }
      if (f.st !== 'act') return [0, 0];
      if (dist(f.x, f.y, f.tx, f.ty) <= v / HZ + 0.05 || el > sec(DAMA.charge.max / DAMA.charge.v) + 6) {
        ev(s, 'slamDama', { x: f.x, y: f.y });
        if (f.wn === 1 && ph >= 2 && toH > 3 && rnd(s) < 0.6) { f.wn = 2; aim(); line(); go(f, 'wind', t); return [0, 0]; } // rebota
        go(f, 'rec', t);
        return [0, 0];
      }
      return [f.dx * v, f.dy * v];
    }
    case 'rec': {
      const rec = f.wn === 1 || f.wn === 2 ? DAMA.charge.rec : f.wn === 3 ? DAMA.grab.rec : m.rec;
      if (el >= sec(rec)) go(f, 'move', t), f.cd = t + sec(ph >= 3 ? 0.35 : 0.6);
      return [0, 0];
    }
  }
  return [0, 0];
}
