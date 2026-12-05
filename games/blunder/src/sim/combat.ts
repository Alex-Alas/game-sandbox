// Combate: daño a las piezas (armadura del Caparazón, espinas del Erizo, postura y ROTO), daño al héroe y cómo se
// resuelve un ataque que le llega (invulnerable, parry, bloqueo, la pieza en alto del Caballo o golpe), la Calma del
// Alfil, el Hambre y el FRENESÍ del Caballo, y la partida anotada. Lo ROJO no se para, no se bloquea ni se corta.
import type { Cfg } from './params.ts';
import { A, HZ, ev, sec, type State, type Foe, type Kind, type Ann, type Cls } from './state.ts';
import { dealMul, dealType, takeMul } from './dmg.ts';

export const NAME: Record<Kind, string> = {
  peon: 'Peón de barro', sabueso: 'Sabueso', morterista: 'Morterista', brote: 'Brote', flor: 'Flor',
  caparazon: 'Caparazón', tirador: 'Tirador', colgada: 'pieza colgada', erizo: 'Erizo', fatuo: 'Fuego Fatuo', ancla: 'Ancla',
  verdugo: 'Verdugo', enjambre: 'Enjambre', fintero: 'Fintero',
  escudero: 'Escudero', brasero: 'Brasero', tambor: 'Tambor', carcelero: 'Carcelero', dama: 'la Dama de las Criptas',
};
// Masa (el héroe pesa 1): reparte los empujones; desde 3 el Caballo no la levanta (la desgarra en el lugar)
export const MASS: Record<Kind, number> = {
  peon: 1, sabueso: 0.8, morterista: 1.6, brote: 99, flor: 3, caparazon: 4, tirador: 1, colgada: 1, erizo: 1.5, fatuo: 0.5, ancla: 4,
  verdugo: 3.5, enjambre: 0.3, fintero: 0.9, escudero: 2.5, brasero: 1.2, tambor: 1.4, carcelero: 1.8, dama: 99,
};
// Lo MORADO (DD-12, desde el nivel 1): un agarre que la GUARDIA no para; se corta pegándole mientras avisa
export const isPurple = (f: Foe) => f.kind === 'carcelero' || (f.kind === 'dama' && f.wn === 3);
export const alive = (f: Foe) => f.st !== 'dead';
export const active = (f: Foe) => f.st !== 'dead' && f.st !== 'spawn';
// En el piso: activa y no en las manos del Caballo ni volando (lo que se puede apuntar, empujar o pisar)
export const grounded = (f: Foe) => active(f) && f.st !== 'held' && f.st !== 'thrown';
export const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(bx - ax, by - ay);
// El campo del Ancla: dentro no hay SALTO ni DIAGONAL (apagado mientras está ROTA)
export const anchorAt = (s: State, c: Cfg, x: number, y: number) =>
  s.foes.find(f => f.kind === 'ancla' && grounded(f) && f.st !== 'roto' && dist(f.x, f.y, x, y) <= c.ANCHOR_R) ?? null;
// ¿(x, y) está delante de la pieza? (dentro de ±70° de hacia dónde mira)
export const inFront = (f: Foe, x: number, y: number) => {
  const dx = x - f.x, dy = y - f.y, d = Math.hypot(dx, dy) || 1;
  return (dx * f.dx + dy * f.dy) / d > Math.cos(70 * Math.PI / 180);
};

// Una línea de la partida anotada
export function note(s: State, side: 'b' | 'n', ann: Ann, txt: string, why?: string, cost = 0) {
  s.notes.push({ t: s.t, side, ann, txt, why, cost: Math.round(cost), n: s.dir.move, room: s.dir.room });
  if (s.notes.length > 240) s.notes.splice(0, s.notes.length - 240);
  ev(s, 'note', { ann, txt });
}

// La Calma del Alfil (0–1): la gasta el tiempo lento; llena, se puede dar el JAQUE
export function addCalma(s: State, c: Cfg, v: number) {
  const p = s.hero, was = p.calma >= 1 - 1e-6;
  if (p.cls === 'caballo') { addFrenzy(s, v); return; } // la Calma del Caballo es la carga del FRENESÍ
  p.calma = Math.max(0, Math.min(1, p.calma + v));
  if (!was && p.calma >= 1 - 1e-6) {
    ev(s, 'calma', { x: p.x, y: p.y });
    note(s, 'b', '', 'Calma llena: JAQUE listo');
  }
  void c;
}
// Cuántos cuadros de la sim dura la elección de la contra (QTE_T son segundos reales con el mundo a QTE_SCALE)
export const qteF = (c: Cfg) => Math.max(3, Math.round(c.QTE_T * c.QTE_SCALE * HZ));
export function addFrenzy(s: State, v: number) {
  const p = s.hero, was = p.frenzy >= 1;
  if (s.t < p.frenzyT && v > 0) return; // en pleno frenesí no se carga el siguiente
  p.frenzy = Math.max(0, Math.min(1, p.frenzy + v));
  if (!was && p.frenzy >= 1) ev(s, 'frenzyReady', { x: p.x, y: p.y });
}
// El Hambre: cada golpe del Caballo le devuelve vida (el doble en FRENESÍ) y carga el frenesí
export function feed(s: State, c: Cfg, hp: number, charge = 1) {
  const p = s.hero;
  if (p.cls !== 'caballo' || s.over) return;
  const k = s.t < p.frenzyT ? 2 : 1;
  p.hp = Math.min(p.hpMax, p.hp + hp * k), p.fedT = s.t;
  addFrenzy(s, c.FRENZY_GAIN * charge);
}

// La pieza muere. La pieza colgada capturada es la remontada (§6.2).
export function kill(s: State, c: Cfg, f: Foe, src: string) {
  const p = s.hero;
  if (p.grab === f.id) p.grab = -1;
  f.st = 'dead', f.stT = s.t, f.hp = 0;
  s.stats.kills++;
  s.dir.killLog.push([s.t, f.mat]);
  p.gold += f.mat + f.fiado; // lo fiado paga el doble: solo el material prestado, no el de la reserva
  ev(s, 'kill', { id: f.id, x: f.x, y: f.y, kind: f.kind, src, elite: f.elite });
  // El Brasero muerto apaga su fuego
  if (f.kind === 'brasero' && s.fires.some(fi => fi.owner === f.id)) { s.fires = s.fires.filter(fi => fi.owner !== f.id); ev(s, 'douse', { x: f.x, y: f.y, id: f.id }); }
  // El élite Rencoroso deja un círculo ROJO donde cayó
  if (f.elite === 'rencoroso') s.shells.push({ x: f.x, y: f.y, r: 2.2, t0: s.t, land: s.t + sec(1), dmg: 16, owner: -1, src: 'rencor' });
  // El élite del enroque suelta la ficha
  if (s.run.elite === f.id) {
    s.run.enroque++, s.run.elite = -1;
    ev(s, 'enroqueGot', { x: f.x, y: f.y });
    note(s, 'b', '!!', 'Ganaste la ficha de ENROQUE: la próxima vez que mueras, te salva');
  }
  // La Dama cae: sus piezas se rinden y la sala termina
  if (f.kind === 'dama') {
    p.gold += 50;
    for (const o of s.foes) if (o !== f && alive(o)) o.st = 'dead', o.stT = s.t, o.hp = 0;
    s.marks = [], s.shells = [], s.bolts = [], s.fires = [], s.dir.bank = 0, s.dir.boss = -1;
    if (s.crown) s.crown = null, p.carry = false;
    s.dir.blunder = null;
    ev(s, 'resign', { x: f.x, y: f.y });
    ev(s, 'slow', { d: 0.6 });
    note(s, 'b', '!!', '¡JAQUE MATE! La Dama cayó: sus piezas se rinden');
  }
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

// Lo ROTO cae (DERRIBO, DESGARRO, JAQUE). La Dama no cae de un golpe: pierde BOSS_TAKE de su vida y se levanta.
export function finish(s: State, c: Cfg, f: Foe, src: string) {
  if (f.kind !== 'dama') { s.stats.dmgBy[src] = (s.stats.dmgBy[src] ?? 0) + Math.max(0, f.hp); kill(s, c, f, src); return; }
  f.st = 'rec', f.stT = s.t, f.hitDone = true, f.post = f.postMax; // se levanta (y el golpe ya no cuenta como a lo ROTO)
  hitFoe(s, c, f, f.hpMax * c.BOSS_TAKE, 0, src, 0, 0, 10);
}

// Las espinas del Erizo: pegarle de frente (con el cuerpo: golpe, zarpazo, pisotón o agarre) lastima al héroe.
// La contra del parry perfecto, lo ROTO y lo que se le tira encima no pinchan.
const SPIKY = new Set(['golpe', 'zarpazo', 'salto', 'desgarro']);
// from = desde dónde llega el ataque (el pisotón llega desde donde saltó, no desde donde cae)
export function thorns(s: State, c: Cfg, f: Foe, src: string, from?: [number, number]): boolean {
  const p = s.hero, [ox, oy] = from ?? [p.x, p.y];
  if (f.kind !== 'erizo' || f.st === 'roto' || !SPIKY.has(src) || !inFront(f, ox, oy)) return false;
  s.stats.thorns++;
  ev(s, 'thorns', { id: f.id, x: f.x, y: f.y });
  if (s.t >= p.invT && p.act !== A.TAKE && p.act !== A.COUNTER) hurtHero(s, c, c.THORN, 'espinas', false, f.x, f.y, false, f);
  return true;
}

// Daño a una pieza. Devuelve true si murió.
export function hitFoe(s: State, c: Cfg, f: Foe, dmg: number, post: number, src: string, kx = 0, ky = 0, stop = 4, from?: [number, number]): boolean {
  if (!active(f)) return false;
  const p = s.hero;
  if (s.t < f.inv) { ev(s, 'clang', { x: f.x, y: f.y }); return false; }
  // El Brote se arranca de un golpe (DD-35): cualquier cosa que le pegue lo mata
  if (f.kind === 'brote' && dmg > 0) {
    s.stats.dmgBy[src] = (s.stats.dmgBy[src] ?? 0) + f.hp;
    ev(s, 'hit', { id: f.id, x: f.x, y: f.y, dmg: Math.round(f.hp), src, armor: false });
    kill(s, c, f, src);
    return true;
  }
  const hero = !!dealType(src);
  let m = 1, pm = 1;
  // El Escudero: el escudo para todo lo que llega de frente (también lo que se le tira); la postura baja poco
  if (f.kind === 'escudero' && f.st !== 'roto' && hero && inFront(f, ...(from ?? [p.x, p.y]))) {
    m = 0, pm = 0.35;
    ev(s, 'clang', { x: f.x, y: f.y }), ev(s, 'shield', { x: f.x, y: f.y, id: f.id });
  }
  if (f.kind === 'caparazon') {
    if (f.st === 'open') m = 1.5, pm = 2;
    else if (f.st !== 'roto') { m = f.armor, pm = 0; ev(s, 'clang', { x: f.x, y: f.y }); }
  }
  if (f.kind === 'erizo' && f.st !== 'roto' && SPIKY.has(src)) {
    if (thorns(s, c, f, src, from)) m = 0.25, pm = 0.25; // de frente casi no le entra
    else m = 1.5, pm = 1.5; // la espalda es blanda
  }
  if (f.st === 'roto') m *= 1.3;
  // Los élites: Blindado (×0,6) y Vínculo (×0,4 mientras viva su pareja); después, Tuercas y Gambitos
  if (f.elite === 'blindado' && f.st !== 'roto') m *= 0.6;
  if (f.elite === 'vinculo' && s.foes.some(o => o.id === f.link && active(o))) m *= 0.4;
  const dm = dealMul(s, c, src);
  m *= dm, pm *= dm;
  const d = dmg * m;
  f.hp -= d, f.post -= post * pm;
  if (f.st === 'open') f.openDmg += d;
  const im = 1 / MASS[f.kind];
  if (f.st !== 'held') f.vx += kx * im, f.vy += ky * im, f.stopT = s.t + stop;
  s.stats.dmgBy[src] = (s.stats.dmgBy[src] ?? 0) + Math.min(d, f.hp + d);
  ev(s, 'hit', { id: f.id, x: f.x, y: f.y, dmg: Math.round(d), src, armor: m < 0.5 });
  if (f.hp <= 0) { kill(s, c, f, src); return true; }
  // Lo MORADO se corta pegándole mientras avisa
  if (hero && d > 0 && f.st === 'wind' && isPurple(f)) {
    f.st = 'rec', f.stT = s.t, f.hitDone = true;
    s.stats.interrupts++;
    ev(s, 'interrupt', { id: f.id, x: f.x, y: f.y });
    note(s, 'b', '!', `Le cortaste el agarre a ${f.kind === 'dama' ? 'la Dama' : `un ${NAME[f.kind]}`}`);
  }
  if (f.post <= 0 && f.st !== 'roto' && f.st !== 'held' && f.st !== 'thrown' && f.kind !== 'colgada') breakFoe(s, c, f);
  return false;
}
export function breakFoe(s: State, c: Cfg, f: Foe) {
  f.st = 'roto', f.stT = s.t, f.rotoT = s.t + sec(c.ROTO_T), f.hitDone = true, f.post = Math.min(f.post, 0);
  ev(s, 'roto', { id: f.id, x: f.x, y: f.y });
}

// Por qué te pegaron y qué pedía (para la partida anotada y el análisis). wrong = hiciste lo prohibido con lo ROJO
// (el Alfil lo paró con la GUARDIA; el Caballo le saltó encima).
function hurtNote(cls: Cls, src: string, red: boolean, wrong: boolean): [Ann, string, string] {
  const nm = (k: string) => k === 'mortero' ? 'mortero' : NAME[k as Kind] ?? k;
  const C = cls === 'caballo';
  if (red && wrong) return C
    ? ['??', `Le saltaste encima a un golpe ROJO (${nm(src)})`, 'Lo ROJO no se corta: saltá a OTRA presa, lejos del área.']
    : ['??', `Paraste un golpe ROJO (${nm(src)})`, 'Lo ROJO no se para: salí de su alcance caminando o cortale el aviso con el DESPEJE.'];
  switch (src) {
    case 'mortero': return ['?', 'Te cayó un mortero', C ? 'Los círculos ROJOS caen donde estabas: salí corriendo o saltá a una presa de afuera.' : 'Los círculos ROJOS caen donde estabas parado: con el tiempo lento te da para salir caminando.'];
    case 'tiro': return ['?', 'Te dio un tiro del Tirador', C ? 'Apunta a donde vas a estar: en el aire no te toca, y el ZARPAZO rompe los tiros.' : 'Soltá la GUARDIA justo antes de que llegue y vuelve hacia él (el DESPEJE también los rompe).'];
    case 'sabueso': return ['?', 'Te mordió un Sabueso', C ? 'Corre más que vos: saltale encima mientras avisa y queda cortado.' : 'Corre más que vos: no huyas; esperalo en GUARDIA y soltala cuando muerde.'];
    case 'caparazon': return ['?', 'Te aplastó un Caparazón', C ? 'El pisotón le rebota: dalo vuelta con el DESGARRO y comételo abierto.' : 'Pará su golpe: cualquier contra lo deja abierto y ahí sí le entra el daño.'];
    case 'flor': return ['?', 'Te barrió una Flor', C ? 'Su golpe es ROJO: se esquiva. Y los Brotes se matan antes de que florezcan.' : 'Su golpe es ROJO: alejate o cortale el aviso con el DESPEJE. Y los Brotes se matan antes de que florezcan.'];
    case 'espinas': return ['?', 'Te clavaste las espinas del Erizo', C ? 'De frente pincha (también el pisotón): saltá a una presa de atrás, agarralo por la espalda o tirale otra pieza.' : 'De frente pincha, pero la contra no: pará su golpe, y la DIAGONAL te deja en su espalda.'];
    case 'fatuo': return ['?', 'Te quemó un Fuego Fatuo', C ? 'Si lo perseguís se va: esperá a que avise (ahí no se mueve) y saltale encima.' : 'Si lo perseguís se va: esperá su golpe y pará con la GUARDIA (la contra no la esquiva).'];
    case 'verdugo': return ['?', 'Te alcanzó el hacha del Verdugo', C ? 'Es ROJO: no se corta. Saltá a otra presa y volvé cuando se recupera (tarda).' : 'Es ROJO y encadena dos hachazos: cortale el aviso con el DESPEJE o salí de su alcance, y castigalo mientras se recupera.'];
    case 'enjambre': return ['?', 'Te picó el Enjambre', C ? 'Son livianos: barrelos con el ZARPAZO o tirale uno contra los otros.' : 'Son muchos y el parry rinde poco: apartalos con el DESPEJE y barrelos con el GOLPE.'];
    case 'fintero': return ['?', 'Te pegó un Fintero', C ? 'Saltale encima al primer aviso: lo cortás aunque sea un amago.' : 'El primer aviso es mentira: no sueltes la GUARDIA en el amago; esperá el segundo, más corto, y soltala ahí.'];
    case 'escudero': return ['?', 'Te empujó un Escudero', C ? 'El escudo para todo de frente: saltá a lo que protege (o por encima, a su espalda).' : 'El escudo para todo de frente: pará su empujón y la DIAGONAL te deja en su espalda; o andá a lo que protege.'];
    case 'fuego': return ['?', 'Te quemaste en el fuego del Brasero', 'El fuego no te busca: te quita lugar. Matá al Brasero y se apaga todo lo suyo.'];
    case 'carcelero': return wrong ? ['??', 'Te agarró un Carcelero en guardia', C ? 'Lo MORADO es un agarre: pegale (o saltale encima) mientras avisa y se corta.' : 'Lo MORADO es un agarre: la GUARDIA no lo para. Pegale con el GOLPE mientras avisa (se corta) o salí de su alcance.']
      : ['?', 'Te agarró un Carcelero', C ? 'Lo MORADO es un agarre: pegale (o saltale encima) mientras avisa y se corta.' : 'Lo MORADO es un agarre: pegale con el GOLPE mientras avisa (se corta) o salí de su alcance.'];
    case 'rencor': return ['?', 'Te alcanzó el rencor de un élite', 'El élite Rencoroso deja un círculo ROJO al morir: matalo y alejate.'];
    case 'dama': return ['?', 'Te alcanzó la Dama', C ? 'Su barrido es BLANCO (saltale encima: la corta); sus embestidas son ROJAS (saltá a otra presa); su agarre es MORADO (pegale mientras avisa).' : 'Su barrido es BLANCO (se para); sus embestidas son ROJAS (salí de la línea de costado); su agarre es MORADO (pegale mientras avisa).'];
    case 'ancla': return ['?', 'Te golpeó el Ancla', C ? 'En su campo no se salta: entrá caminando y desgarrale la cadena.' : 'En su campo no hay DIAGONAL: pará su golpe (es BLANCO) con la CLAVADA o el DESVÍO y derribala.'];
    default: return ['?', `Te pegó un ${nm(src)}`, C ? 'Lo BLANCO se corta: saltale encima mientras avisa.' : 'Lo BLANCO se para: mantené la GUARDIA para verlo venir y soltala justo antes del golpe.'];
  }
}

export function hurtHero(s: State, c: Cfg, dmg: number, src: string, red: boolean, fx: number, fy: number, wrong: boolean, by: Foe | null = null) {
  const p = s.hero, t = s.t, d = dmg * s.dir.dmgMul * c.FOE_DMG * takeMul(s, c, src);
  p.hp -= d;
  dropHeld(s, c);
  p.act = A.HURT, p.actT = t, p.invT = t + sec(c.HURT_INV), p.buf = null;
  let nx = p.x - fx, ny = p.y - fy;
  const l = Math.hypot(nx, ny) || 1;
  nx /= l, ny /= l;
  p.vx = nx * 7, p.vy = ny * 7;
  if (p.cls === 'caballo') addFrenzy(s, -0.2);
  else p.calma = Math.max(0, p.calma - c.CALMA_HURT);
  s.stats.taken += d;
  s.stats.hurtBy[src] = (s.stats.hurtBy[src] ?? 0) + d;
  s.dir.dmgLog.push([t, d]);
  const [ann, txt, why] = hurtNote(p.cls, src, red, wrong);
  note(s, 'b', ann, txt, why, d);
  ev(s, 'hurt', { x: p.x, y: p.y, dmg: Math.round(d), src, red, id: by?.id ?? -1 });
  if (p.carry && s.crown) {
    p.carry = false, s.crown.carried = false, s.crown.x = p.x, s.crown.y = p.y;
    ev(s, 'crownDrop', { x: p.x, y: p.y });
    note(s, 'b', '?', 'Se te cayó la corona', p.cls === 'caballo' ? 'Con la corona en la mano, el SALTO sigue andando: saltá de presa en presa hasta la casilla.' : 'Con la corona en la mano, la GUARDIA y el DESPEJE siguen andando.');
  }
  if (p.hp <= 0) { p.hp = 0; s.over = 'dead', s.overT = t; ev(s, 'dead', { x: p.x, y: p.y }); }
}

// Si le pegan al Caballo con una pieza en alto, la suelta (cae aturdida)
export function dropHeld(s: State, c: Cfg) {
  const p = s.hero, f = p.grab >= 0 ? s.foes.find(e => e.id === p.grab) : undefined;
  p.grab = -1;
  if (!f || f.st !== 'held') return;
  f.st = 'rec', f.stT = s.t, f.vx = f.vy = 0, f.x = p.x + p.fx * (p.r + f.r + 0.05), f.y = p.y + p.fy * (p.r + f.r + 0.05);
  ev(s, 'drop', { id: f.id, x: f.x, y: f.y });
  void c;
}

// El parry cuerpo a cuerpo del Alfil: la pieza queda congelada y el mundo casi quieto mientras se elige la contra
// (hero.ts → stepQte). Si no se elige, sale una contra floja.
export function startQte(s: State, c: Cfg, f: Foe) {
  const p = s.hero, t = s.t, n = qteF(c);
  p.act = A.QTE, p.actT = t, p.qte = f.id, p.buf = null, p.vx = p.vy = 0;
  s.scale = c.QTE_SCALE; // desde este mismo cuadro (el héroe ya se movió en este paso)
  const dx = f.x - p.x, dy = f.y - p.y, l = Math.hypot(dx, dy) || 1;
  p.fx = dx / l, p.fy = dy / l;
  f.hitDone = true, f.st = 'rec', f.stT = t, f.stopT = t + n + 1, f.vx = f.vy = 0;
  ev(s, 'qte', { id: f.id, x: f.x, y: f.y, n });
}

// Un ataque llega al héroe desde (fx, fy). melee: es cuerpo a cuerpo (el parry contraataca). Devuelve qué pasó.
export function attackHero(s: State, c: Cfg, f: Foe | null, dmg: number, red: boolean, fx: number, fy: number, src: string, melee: boolean):
  'perfect' | 'block' | 'dodge' | 'hit' | 'none' {
  const p = s.hero, t = s.t;
  if (s.over) return 'none';
  if (p.act === A.TAKE || p.act === A.COUNTER || p.act === A.ROAR || p.act === A.QTE || p.act === A.DIAG || p.act === A.ULT) return 'none';
  if (t < p.invT) return 'dodge';
  let tx = fx - p.x, ty = fy - p.y;
  const l = Math.hypot(tx, ty) || 1;
  tx /= l, ty /= l;
  if (f && s.t < f.buffT) dmg *= c.DRUM_K; // el redoble del Tambor
  // Lo MORADO: un agarre que ni la GUARDIA ni el parry ni la pieza en alto paran; agarrado, quedás quieto un rato
  if (f && isPurple(f)) {
    const guarded = p.act === A.GUARD || p.act === A.PARRY;
    hurtHero(s, c, dmg * (guarded ? 1.5 : 1), f.kind, false, fx, fy, guarded, f);
    p.vx = p.vy = 0, p.actT = t + sec(c.GRAB_STUN);
    ev(s, 'grabbed', { x: p.x, y: p.y, id: f.id });
    return 'hit';
  }
  // El Caballo con una pieza en alto: lo BLANCO que viene de frente se lo come la pieza
  if (p.act === A.HOLD && !red && tx * p.fx + ty * p.fy > 0.1) {
    const h = s.foes.find(e => e.id === p.grab);
    if (h) {
      ev(s, 'block', { x: p.x, y: p.y, dmg: 0, meat: true });
      hitFoe(s, c, h, dmg * s.dir.dmgMul * c.FOE_DMG, 0, src === 'tiro' ? 'tiro' : 'escudo');
      if (h.st === 'dead') p.grab = -1;
      return 'block';
    }
  }
  // El parry del Alfil: la ventana que abre soltar la GUARDIA (360°)
  if (p.act === A.PARRY && !red) {
    p.parried = true;
    s.stats.parries++;
    if (f?.kind === 'enjambre') { // el parry rinde poco: lo aparta, sin contra y casi sin Calma
      f.vx += tx * 7, f.vy += ty * 7, f.stopT = t + 10, f.st = 'rec', f.stT = t, f.hitDone = true;
      addCalma(s, c, c.CALMA_PARRY * 0.15);
      ev(s, 'swatted', { x: f.x, y: f.y, id: f.id });
      return 'perfect';
    }
    s.stats.perfect++;
    ev(s, 'parry', { x: p.x, y: p.y, fx, fy, melee: melee && !!f });
    note(s, 'b', '!', `Parry (${melee && f ? NAME[f.kind] : 'tiro'})`);
    addCalma(s, c, c.CALMA_PARRY);
    if (melee && f) startQte(s, c, f);
    else ev(s, 'slow', { d: 0.2 });
    return 'perfect';
  }
  // La GUARDIA sostenida bloquea de frente: pasa algo de daño
  if (p.act === A.GUARD && !red && tx * p.fx + ty * p.fy > 0.1) {
    const chip = dmg * s.dir.dmgMul * c.FOE_DMG * c.BLOCK_CHIP;
    p.hp -= chip, p.vx -= tx * 3, p.vy -= ty * 3;
    s.stats.blocks++, s.stats.taken += chip;
    s.dir.dmgLog.push([t, chip]);
    ev(s, 'block', { x: p.x, y: p.y, dmg: Math.round(chip) });
    if (p.hp <= 0) { p.hp = 0; s.over = 'dead', s.overT = t; note(s, 'b', '?', 'Te rompieron la guardia', 'La guardia sostenida deja pasar daño: soltala justo antes del golpe (parry).', chip); ev(s, 'dead', { x: p.x, y: p.y }); }
    return 'block';
  }
  // Lo prohibido con lo ROJO: pararlo (Alfil) o haberle saltado encima recién (Caballo)
  const wrong = red && (p.act === A.GUARD || p.act === A.PARRY || (p.cls === 'caballo' && !!f && p.take === f.id && t - p.landT < 40));
  hurtHero(s, c, dmg, src, red, fx, fy, wrong, f);
  return 'hit';
}
