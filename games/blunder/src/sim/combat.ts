// Combate: daño a las piezas (armadura del Caparazón, postura y ROTO), daño al héroe y cómo se resuelve un ataque que
// le llega (esquiva, parry perfecto, bloqueo o golpe), la Calma y la partida anotada. Lo ROJO no se para ni se bloquea.
import type { Cfg } from './params.ts';
import { A, ev, sec, type State, type Foe, type Kind, type Ann } from './state.ts';

export const NAME: Record<Kind, string> = {
  peon: 'Peón de barro', sabueso: 'Sabueso', morterista: 'Morterista', brote: 'Brote', flor: 'Flor',
  caparazon: 'Caparazón', tirador: 'Tirador', colgada: 'pieza colgada',
};
export const MASS: Record<Kind, number> = { peon: 1, sabueso: 0.8, morterista: 1.6, brote: 99, flor: 3, caparazon: 4, tirador: 1, colgada: 1 };
export const alive = (f: Foe) => f.st !== 'dead';
export const active = (f: Foe) => f.st !== 'dead' && f.st !== 'spawn';
export const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(bx - ax, by - ay);

// Una línea de la partida anotada
export function note(s: State, side: 'b' | 'n', ann: Ann, txt: string, why?: string, cost = 0) {
  s.notes.push({ t: s.t, side, ann, txt, why, cost: Math.round(cost), n: s.dir.move, room: s.dir.room });
  if (s.notes.length > 240) s.notes.splice(0, s.notes.length - 240);
  ev(s, 'note', { ann, txt });
}

export function addCalma(s: State, c: Cfg, v: number) {
  const p = s.hero;
  p.calma = Math.max(0, p.calma + v);
  if (p.calma >= 1) {
    p.calma = 0, p.free = Math.min(6, p.free + c.FREE_TAKES);
    ev(s, 'calma', { x: p.x, y: p.y });
    note(s, 'b', '', `CALMA: ${p.free} derribos libres`);
  }
}

// La pieza muere. La pieza colgada capturada es la remontada (§6.2).
export function kill(s: State, c: Cfg, f: Foe, src: string) {
  const p = s.hero;
  f.st = 'dead', f.stT = s.t, f.hp = 0;
  s.stats.kills++;
  s.dir.killLog.push([s.t, f.mat]);
  p.gold += f.mat + f.fiado; // lo fiado paga el doble: solo el material prestado, no el de la reserva
  ev(s, 'kill', { id: f.id, x: f.x, y: f.y, kind: f.kind, src });
  if (f.kind === 'colgada') {
    const heal = Math.round(p.hpMax * f.reward);
    p.hp = Math.min(p.hpMax, p.hp + heal);
    addCalma(s, c, 0.5);
    p.gold += 10;
    s.stats.captures++;
    s.dir.blunder = null, s.dir.blunderCd = s.t + sec(c.BLUNDER_CD);
    ev(s, 'capture', { x: f.x, y: f.y, heal });
    note(s, 'b', '!!', `Capturaste la pieza colgada (+${heal} de vida)`);
  }
}

// Daño a una pieza. Devuelve true si murió.
export function hitFoe(s: State, c: Cfg, f: Foe, dmg: number, post: number, src: string, kx = 0, ky = 0, stop = 4): boolean {
  if (!active(f)) return false;
  let m = 1, pm = 1;
  if (f.kind === 'caparazon') {
    if (f.st === 'open') m = 1.5, pm = 2;
    else if (f.st !== 'roto') { m = f.armor, pm = 0; ev(s, 'clang', { x: f.x, y: f.y }); }
  }
  if (f.st === 'roto') m *= 1.3;
  const d = dmg * m;
  f.hp -= d, f.post -= post * pm;
  if (f.st === 'open') f.openDmg += d;
  const im = 1 / MASS[f.kind];
  f.vx += kx * im, f.vy += ky * im, f.stopT = s.t + stop;
  s.stats.dmgBy[src] = (s.stats.dmgBy[src] ?? 0) + Math.min(d, f.hp + d);
  ev(s, 'hit', { id: f.id, x: f.x, y: f.y, dmg: Math.round(d), src, armor: m < 0.5 });
  if (f.hp <= 0) { kill(s, c, f, src); return true; }
  if (f.post <= 0 && f.st !== 'roto' && f.kind !== 'colgada') breakFoe(s, c, f);
  return false;
}
export function breakFoe(s: State, c: Cfg, f: Foe) {
  f.st = 'roto', f.stT = s.t, f.rotoT = s.t + sec(c.ROTO_T), f.hitDone = true, f.post = Math.min(f.post, 0);
  ev(s, 'roto', { id: f.id, x: f.x, y: f.y });
}

// Por qué te pegaron y qué pedía (para la partida anotada y el análisis)
function hurtNote(src: string, red: boolean, guarding: boolean): [Ann, string, string] {
  if (red && guarding) return ['??', `Paraste un golpe ROJO (${src === 'mortero' ? 'mortero' : NAME[src as Kind] ?? src})`, 'Lo ROJO no se para: se esquiva con PASO.'];
  switch (src) {
    case 'mortero': return ['?', 'Te cayó un mortero', 'Los círculos ROJOS caen donde estabas parado: movete, no te quedes quieto.'];
    case 'tiro': return ['?', 'Te dio un tiro del Tirador', 'Apunta a donde vas a estar: cambiá de dirección o pará el tiro con la GUARDIA (vuelve).'];
    case 'sabueso': return ['?', 'Te mordió un Sabueso', 'Corre más que vos: no huyas, pará su embestida o esquivala de costado.'];
    case 'caparazon': return ['?', 'Te aplastó un Caparazón', 'Pará su golpe: queda abierto y ahí sí le entra el daño.'];
    case 'flor': return ['?', 'Te barrió una Flor', 'Su golpe es ROJO: se esquiva. Y los Brotes se matan antes de que florezcan.'];
    default: return ['?', `Te pegó un ${NAME[src as Kind] ?? src}`, 'Lo BLANCO se para (GUARDIA) o se esquiva (PASO).'];
  }
}

export function hurtHero(s: State, c: Cfg, dmg: number, src: string, red: boolean, fx: number, fy: number, guarding: boolean) {
  const p = s.hero, t = s.t, d = dmg * s.dir.dmgMul * c.FOE_DMG;
  p.hp -= d;
  p.act = A.HURT, p.actT = t, p.invT = t + sec(c.HURT_INV), p.buf = null;
  let nx = p.x - fx, ny = p.y - fy;
  const l = Math.hypot(nx, ny) || 1;
  nx /= l, ny /= l;
  p.vx = nx * 7, p.vy = ny * 7;
  p.calma = Math.max(0, p.calma - c.CALMA_HURT);
  s.stats.taken += d;
  s.stats.hurtBy[src] = (s.stats.hurtBy[src] ?? 0) + d;
  s.dir.dmgLog.push([t, d]);
  const [ann, txt, why] = hurtNote(src, red, guarding);
  note(s, 'b', ann, txt, why, d);
  ev(s, 'hurt', { x: p.x, y: p.y, dmg: Math.round(d), src, red });
  if (p.carry && s.crown) {
    p.carry = false, s.crown.carried = false, s.crown.x = p.x, s.crown.y = p.y;
    ev(s, 'crownDrop', { x: p.x, y: p.y });
    note(s, 'b', '?', 'Se te cayó la corona', 'Con la corona en la mano, la GUARDIA y el PASO siguen andando.');
  }
  if (p.hp <= 0) { p.hp = 0; s.over = 'dead', s.overT = t; ev(s, 'dead', { x: p.x, y: p.y }); }
}

function perfectDodge(s: State, c: Cfg) {
  const p = s.hero;
  p.perfectDone = true;
  s.stats.pdodges++;
  ev(s, 'pdodge', { x: p.x, y: p.y });
  ev(s, 'slow', { d: 0.3 });
  note(s, 'b', '!', 'Esquiva perfecta');
  addCalma(s, c, c.CALMA_DODGE);
}

// El parry perfecto contra una pieza cuerpo a cuerpo: contraataque invulnerable. El Caparazón queda abierto antes de
// recibirlo (y más tiempo); las demás quedan tambaleando si no se rompieron.
function counter(s: State, c: Cfg, f: Foe) {
  const p = s.hero, t = s.t;
  let dx = f.x - p.x, dy = f.y - p.y;
  const l = Math.hypot(dx, dy) || 1;
  dx /= l, dy /= l;
  p.act = A.COUNTER, p.actT = t, p.dx = dx, p.dy = dy, p.fx = dx, p.fy = dy, p.invT = Math.max(p.invT, t + 14);
  f.hitDone = true;
  if (f.kind === 'caparazon') f.st = 'open', f.stT = t + Math.round(0.3 * sec(c.OPEN_T)), f.openDmg = 0; // abierto 1,3 veces más
  const killed = hitFoe(s, c, f, c.COUNTER_DMG, c.COUNTER_POST, 'contra', dx * 5, dy * 5, 8);
  if (!killed && f.st !== 'roto' && f.st !== 'open') f.st = 'rec', f.stT = t;
}

// Un ataque llega al héroe desde (fx, fy). melee: es cuerpo a cuerpo (el parry contraataca). Devuelve qué pasó.
export function attackHero(s: State, c: Cfg, f: Foe | null, dmg: number, red: boolean, fx: number, fy: number, src: string, melee: boolean):
  'perfect' | 'block' | 'dodge' | 'hit' | 'none' {
  const p = s.hero, t = s.t;
  if (s.over) return 'none';
  if (p.act === A.TAKE || p.act === A.COUNTER) return 'none';
  if (t < p.invT) {
    if (p.act === A.DODGE && !p.perfectDone && t - p.actT <= sec(c.DODGE_PERFECT)) perfectDodge(s, c);
    return 'dodge';
  }
  if (p.act === A.GUARD && !red) {
    if (t - p.actT <= sec(c.PARRY_PERFECT)) {
      p.parried = true;
      s.stats.parries++, s.stats.perfect++;
      ev(s, 'parry', { x: p.x, y: p.y, fx, fy });
      ev(s, 'slow', { d: 0.22 });
      note(s, 'b', '!', `GUARDIA perfecta (${melee && f ? NAME[f.kind] : 'tiro'})`);
      addCalma(s, c, c.CALMA_PARRY);
      if (melee && f) counter(s, c, f);
      return 'perfect';
    }
    let tx = fx - p.x, ty = fy - p.y;
    const l = Math.hypot(tx, ty) || 1;
    tx /= l, ty /= l;
    if (tx * p.fx + ty * p.fy > 0.1) {
      const chip = dmg * s.dir.dmgMul * c.FOE_DMG * c.BLOCK_CHIP;
      p.hp -= chip, p.vx -= tx * 3, p.vy -= ty * 3, p.parried = true;
      s.stats.blocks++, s.stats.taken += chip;
      s.dir.dmgLog.push([t, chip]);
      ev(s, 'block', { x: p.x, y: p.y, dmg: Math.round(chip) });
      if (p.hp <= 0) { p.hp = 0; s.over = 'dead', s.overT = t; note(s, 'b', '?', 'Te rompieron la guardia', 'La guardia sostenida deja pasar daño: buscá el parry perfecto.', chip); ev(s, 'dead', { x: p.x, y: p.y }); }
      return 'block';
    }
  }
  hurtHero(s, c, dmg, src, red, fx, fy, p.act === A.GUARD);
  return 'hit';
}
