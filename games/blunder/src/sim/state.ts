// Estado de la sim: datos planos (ida y vuelta por JSON), tiempo en cuadros de 60 Hz, eventos { k, … } por paso.
import type { Cfg } from './params.ts';
import { START } from './arena.ts';

export const HZ = 60;
export const sec = (v: number) => Math.round(v * HZ);

// Entrada por cuadro: el joystick ya girado al mundo (mx, my), la mira opcional (ax, ay; cero = sin mira) y los
// cuatro botones como nivel (la sim detecta los aprietes comparando con el cuadro anterior).
export type Input = { mx: number, my: number, ax: number, ay: number, atk: boolean, guard: boolean, dodge: boolean, take: boolean };
export const NO_INPUT: Input = { mx: 0, my: 0, ax: 0, ay: 0, atk: false, guard: false, dodge: false, take: false };
export type Btn = 'atk' | 'guard' | 'dodge' | 'take';
export const BTNS: readonly Btn[] = ['atk', 'guard', 'dodge', 'take'];

// Los cuatro botones son ranuras: cada clase les pone su verbo (Alfil: GOLPE, GUARDIA, DESPEJE, JAQUE; Caballo:
// ZARPAZO, DESGARRO, SALTO, FRENESÍ). Las acciones del Alfil: GUARD (guardia sostenida: bloqueo y tiempo lento),
// PARRY (la ventana que abre soltarla), QTE (el parry entró: se elige la contra con el mundo casi quieto), COUNTER
// (la contra: CLAVADA, DESVÍO o la de sin elegir), DIAG (la DIAGONAL: se desliza a la espalda), TAKE (el DERRIBO, que
// sale del GOLPE sobre lo ROTO), SHOVE (el DESPEJE) y ULT (el JAQUE). Las del Caballo: JUMP (vuelo + aterrizaje), GRAB
// (arranque del desgarro), HOLD (con una pieza en alto), THROW (la suelta) y ROAR (el arranque del frenesí).
export const A = {
  NONE: 0, ATK: 1, GUARD: 2, TAKE: 4, COUNTER: 5, HURT: 6, JUMP: 7, GRAB: 8, HOLD: 9, THROW: 10, ROAR: 11,
  PARRY: 12, QTE: 13, DIAG: 14, SHOVE: 15, ULT: 16,
} as const;
export type Act = typeof A[keyof typeof A];
export type Cls = 'alfil' | 'caballo';
export const CLASSES: readonly Cls[] = ['alfil', 'caballo'];

export type Hero = {
  cls: Cls,
  x: number, y: number, vx: number, vy: number, fx: number, fy: number, r: number,
  hp: number, hpMax: number, calma: number,
  act: Act, actT: number, combo: number, swing: number, hitAny: boolean,
  dx: number, dy: number, sx: number, sy: number, take: number,
  invT: number, stopT: number, guardLag: number, parried: boolean, lastTakeT: number,
  dodgeCd: number, // la recarga de la ranura dodge: el DESPEJE del Alfil, el SALTO del Caballo
  prev: Record<Btn, boolean>, buf: { k: Btn, t: number } | null,
  carry: boolean, runDx: number, runDy: number, runT: number, gold: number,
  // El Alfil: la pieza fijada (−1 = ninguna; la calcula la sim cada cuadro), si está en tiempo lento, cuándo abrió la
  // última ventana de parry y cuándo dio el último DESPEJE (el Fintero los mira), la pieza de la contra que se elige y
  // las del JAQUE en orden, qué contra eligió y cuánto se acerca el GOLPE que arranca (m). La DIAGONAL cae en (jx, jy).
  lock: number, bt: boolean, parryT: number, shoveT: number, qte: number, ult: number[], cnt: string, lunge: number,
  // El Caballo: carga del FRENESÍ (0–1) y hasta cuándo dura, la presa del SALTO (−1 = ninguna; la calcula la sim
  // cada cuadro para el dibujo y los botones), la pieza en alto, dónde cae el salto y cuándo comió por última vez
  frenzy: number, frenzyT: number, prey: number, grab: number, jx: number, jy: number, fedT: number, landT: number,
  jlost: number, // la presa del salto en vuelo se teletransportó (Fuego Fatuo): su id, o −1
};

export type Kind = 'peon' | 'sabueso' | 'morterista' | 'brote' | 'flor' | 'caparazon' | 'tirador' | 'colgada' | 'erizo' | 'fatuo' | 'ancla'
  | 'verdugo' | 'enjambre' | 'fintero';
// held = en alto en las manos del Caballo; thrown = lanzada (un proyectil hasta que choca o se frena)
export type St = 'spawn' | 'move' | 'wind' | 'act' | 'rec' | 'open' | 'roto' | 'flee' | 'held' | 'thrown' | 'dead';
export type Foe = {
  id: number, kind: Kind, x: number, y: number, vx: number, vy: number, r: number,
  hp: number, hpMax: number, post: number, postMax: number, mat: number, fiado: number,
  st: St, stT: number, dx: number, dy: number, tx: number, ty: number,
  stopT: number, rotoT: number, cd: number, swingHit: number, hitDone: boolean,
  armor: number, openDmg: number, born: number, reward: number, strafe: number,
  blinkT: number, // Fuego Fatuo: desde cuándo puede volver a teletransportarse
  wn: number, // qué aviso del ataque va: 0 el primero; el Verdugo encadena otro hachazo y el Fintero amaga antes del de verdad
  fooled: number, // el Fintero: el aviso (su stT) en que ya te comiste el amago
};
export type Shell = { x: number, y: number, r: number, t0: number, land: number, dmg: number, owner: number };
export type Bolt = { x: number, y: number, vx: number, vy: number, dmg: number, owner: number, refl: boolean, born: number };
export type Mark = { x: number, y: number, kind: Kind, t0: number, at: number, fiado: number, reward: number };
export type Crown = { x: number, y: number, tx: number, ty: number, carried: boolean, t0: number, until: number, reward: number };

export type Ann = '' | '!' | '!!' | '?' | '??';
// Una línea de la partida anotada: side 'n' = el Contrincante (negras), 'b' = vos. cost = vida que costó (para el
// análisis), why = la respuesta que pedía la pregunta.
export type Note = { t: number, side: 'b' | 'n', ann: Ann, txt: string, why?: string, cost: number, n: number, room: number };

export type Stats = {
  frames: number, still: number, flee: number, straight: number,
  dmgBy: Record<string, number>, hurtBy: Record<string, number>, taken: number,
  parries: number, perfect: number, blocks: number, takes: number,
  swings: number, whiffs: number, windows: number, blooms: number, kills: number,
  blunders: number, captures: number, promos: number, rooms: number,
  // El Caballo y las contras: saltos, cortes (salto sobre un aviso BLANCO), saltos a piezas sueltas (sin leer),
  // saltos al vacío (el Fuego Fatuo se fue), agarres, lanzamientos que chocaron, frenesís, espinas, anclados
  jumps: number, cuts: number, loose: number, voids: number, grabs: number, throwHits: number, frenzies: number,
  thorns: number, anchored: number, seen: Record<string, number>,
  // Las contras del Alfil: amagos del Fintero que te comiste y ventanas de parry abiertas al aire (la guardia ansiosa)
  feints: number, lags: number,
  // El Alfil: cuadros en tiempo lento, contras por tipo (clavada, desvio, diagonal, contra = sin elegir), DESPEJES,
  // avisos que cortó el DESPEJE (interrupts) y JAQUES
  bt: number, qte: Record<string, number>, shoves: number, interrupts: number, jaques: number,
};
export const newStats = (): Stats => ({
  frames: 0, still: 0, flee: 0, straight: 0, dmgBy: {}, hurtBy: {}, taken: 0,
  parries: 0, perfect: 0, blocks: 0, takes: 0, swings: 0, whiffs: 0,
  windows: 0, blooms: 0, kills: 0, blunders: 0, captures: 0, promos: 0, rooms: 0,
  jumps: 0, cuts: 0, loose: 0, voids: 0, grabs: 0, throwHits: 0, frenzies: 0, thorns: 0, anchored: 0, seen: {}, feints: 0, lags: 0,
  bt: 0, qte: {}, shoves: 0, interrupts: 0, jaques: 0,
});

export type Blunder = { kind: 'colgada' | 'corona', id: number, until: number, reward: number };
export type Dir = {
  room: number, bank: number, bankMax: number, table: number, fiado: number, fiadoMax: number,
  hpMul: number, dmgMul: number, nextRefill: number, move: number, last: string,
  killLog: [number, number][], dmgLog: [number, number][], eval: number, behindT: number,
  blunderCd: number, rollT: number, blunder: Blunder | null, counter: Kind | '', reading: string, counterSpent: number,
  fast: boolean,
};

export type Ev = { k: string, [key: string]: unknown };
export type State = {
  t: number, rng: number, seed: number,
  hero: Hero, foes: Foe[], shells: Shell[], bolts: Bolt[], marks: Mark[], crown: Crown | null,
  dir: Dir, notes: Note[], stats: Stats, stats0: Stats, ev: Ev[], nextId: number, swingId: number,
  over: '' | 'dead' | 'clear', overT: number,
  scale: number, // a qué velocidad corre el mundo (el tiempo lento del Alfil): el cliente lo aplica al reloj
};

export const ev = (s: State, k: string, o: Record<string, unknown> = {}) => { s.ev.push({ k, ...o }); };

export function newHero(c: Cfg, cls: Cls = 'alfil'): Hero {
  const hp = cls === 'caballo' ? c.C_HP : c.HP;
  return {
    cls, x: START[0], y: START[1], vx: 0, vy: 0, fx: 1, fy: 0, r: cls === 'caballo' ? 0.42 : 0.38,
    hp, hpMax: hp, calma: cls === 'alfil' ? c.CALMA_START : 0,
    act: A.NONE, actT: 0, combo: 0, swing: 0, hitAny: false,
    dx: 1, dy: 0, sx: 0, sy: 0, take: -1,
    invT: 0, stopT: 0, guardLag: 0, parried: false, lastTakeT: -999, dodgeCd: 0,
    prev: { atk: false, guard: false, dodge: false, take: false }, buf: null,
    carry: false, runDx: 0, runDy: 0, runT: 0, gold: 0,
    lock: -1, bt: false, parryT: -999, shoveT: -999, qte: -1, ult: [], cnt: '', lunge: 0,
    frenzy: 0, frenzyT: 0, prey: -1, grab: -1, jx: 0, jy: 0, fedT: -999, landT: -999, jlost: -1,
  };
}

// Una sala nueva. Lo que sigue de la run (clase, vida, oro, carga del frenesí, estadísticas, notas) se pasa en `from`.
export function newState(c: Cfg, o: { seed?: number, room?: number, from?: State, cls?: Cls } = {}): State {
  const room = o.room ?? 0, seed = o.seed ?? 1;
  const bank = Math.round(c.BANK * Math.pow(c.BANK_G, room));
  const hero = newHero(c, o.from?.hero.cls ?? o.cls ?? 'alfil');
  const stats = o.from ? o.from.stats : newStats();
  if (o.from) { // la vida se arrastra; REST_HEAL es provisorio hasta las puertas de F3
    hero.hpMax = o.from.hero.hpMax, hero.gold = o.from.hero.gold, hero.frenzy = o.from.hero.frenzy;
    hero.calma = Math.max(hero.calma, o.from.hero.calma); // la Calma no baja de la de arranque
    hero.hp = Math.min(hero.hpMax, o.from.hero.hp + Math.round(hero.hpMax * c.REST_HEAL));
  }
  return {
    t: 0, rng: (seed * 2654435761 + room * 97) | 0, seed, hero, foes: [], shells: [], bolts: [], marks: [], crown: null,
    dir: {
      room, bank, bankMax: bank, table: Math.round(c.TABLE + c.TABLE_G * room), fiado: 0, fiadoMax: Math.round(bank * c.FIADO),
      hpMul: Math.pow(c.HP_G, room), dmgMul: 1 + 0.04 * room, nextRefill: sec(0.6), move: o.from?.dir.move ?? 0, last: '',
      killLog: [], dmgLog: [], eval: 0, behindT: 0, blunderCd: sec(8), rollT: 0, blunder: null,
      counter: o.from?.dir.counter ?? '', reading: o.from?.dir.reading ?? '', counterSpent: 0, fast: false,
    },
    notes: o.from ? o.from.notes.slice(-120) : [], stats, stats0: structuredClone(stats), ev: [],
    nextId: 1, swingId: 0, over: '', overT: 0, scale: 1,
  };
}
