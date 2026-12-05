// La run (GDD §8–§9, F3; DD-36 a DD-41): actos de ACT_ROOMS salas y un jefe. Al limpiar una sala se cobra su premio
// (Tuerca a elegir de tres, Gambito de dos o ninguno, TABLAS que curan, ORO) y se elige la próxima puerta, que
// muestra lo que paga. Con poca vida aparece el CONTRAJUEGO (más material y dos élites; paga cura grande y un Gambito
// extra) y una vez por acto el ENROQUE (un élite que guarda una ficha: al morir, saltás a una esquina con media vida).
// Todo puro: el cliente llama a claim → pick → doors → enter.
import type { Cfg } from './params.ts';
import { A, sec, ev, newState, type State, type Door, type Prize, type Cls } from './state.ts';
import { W, H, insidePillar } from './arena.ts';
import { dist, dropHeld, grounded, note } from './combat.ts';

export type Pick = { id: string, name: string, txt: string, cls?: Cls };
// Las Tuercas: se apilan (cada una suma lo mismo otra vez)
export const TUERCAS: Pick[] = [
  { id: 'vida', name: 'Tuerca de vida', txt: '+12 % de vida máxima (y te cura eso)' },
  { id: 'paso', name: 'Tuerca de paso', txt: '+6 % de velocidad' },
  { id: 'corte', name: 'Filo', txt: '+15 % de daño de CORTE' },
  { id: 'impacto', name: 'Contrapeso', txt: '+15 % de daño de IMPACTO' },
  { id: 'r_corte', name: 'Cota', txt: '−12 % del daño de CORTE (Sabueso, tiros, espinas, Verdugo, Fintero, Enjambre)' },
  { id: 'r_impacto', name: 'Coraza', txt: '−12 % del daño de IMPACTO (Peón, Caparazón, Ancla, Escudero, la Dama)' },
  { id: 'r_fuego', name: 'Ceniza', txt: '−15 % del daño de FUEGO (morteros, Fuego Fatuo, el fuego del Brasero)' },
  { id: 'r_sombra', name: 'Vela', txt: '−15 % del daño de SOMBRA (Flor, Carcelero, Rencoroso)' },
  { id: 'calma', cls: 'alfil', name: 'Tuerca de calma', txt: '+0,1 de Calma al empezar la sala y de la que vuelve sola' },
  { id: 'hambre', cls: 'caballo', name: 'Tuerca de buche', txt: '−12 % de Hambre' },
];
// Qué pega cada tipo, por clase (para el texto de las Tuercas de daño)
const DEALS: Record<Cls, Record<string, string>> = {
  alfil: { corte: 'GOLPE, CLAVADA, DIAGONAL, JAQUE', impacto: 'DESVÍO, DESPEJE, tiros devueltos' },
  caballo: { corte: 'ZARPAZO', impacto: 'SALTO, DESGARRO, lanzamientos' },
};
export const tuercaTxt = (t: Pick, cls: Cls) => DEALS[cls][t.id] ? `${t.txt} (${DEALS[cls][t.id]})` : t.txt;

// Los Gambitos: side-grades (ganás algo, perdés otra cosa); cada uno, una vez por run
export const GAMBITS: Pick[] = [
  { id: 'voto', cls: 'alfil', name: 'Voto de silencio', txt: 'Las contras y los tiros devueltos pegan el doble. El GOLPE ya no pega: solo DERRIBA.' },
  { id: 'fianchetto', cls: 'alfil', name: 'Fianchetto', txt: 'El JAQUE sale con media Calma. La GUARDIA ya no pone el tiempo lento.' },
  { id: 'correa', cls: 'caballo', name: 'Sin correa', txt: 'El SALTO no se recarga. El Hambre consume el doble.' },
  { id: 'estampida', cls: 'caballo', name: 'Estampida', txt: 'El FRENESÍ dura el doble. El ZARPAZO ya no te da de comer.' },
  { id: 'envenenado', name: 'Peón envenenado', txt: 'Pegás +35 %. Te pegan +35 %.' },
  { id: 'sacrificio', name: 'Sacrificio', txt: '−30 % de vida máxima. El Contrincante se confía el doble de seguido (más blunders).' },
];
export const has = (s: State, g: string) => s.run.gambits.includes(g);

export const PRIZE_NAME: Record<Prize, string> = {
  tuerca: 'TUERCA', gambito: 'GAMBITO', tablas: 'TABLAS', oro: 'ORO', contrajuego: 'CONTRAJUEGO', enroque: 'ENROQUE', jefe: 'JEFE',
};
// Lo que paga cada puerta (para el botón)
export function prizeTxt(c: Cfg, p: Prize): string {
  switch (p) {
    case 'tuerca': return 'elegís una Tuerca de tres';
    case 'gambito': return 'elegís un Gambito de dos (o ninguno)';
    case 'tablas': return `curás ${Math.round(c.TABLAS_HEAL * 100)} %`;
    case 'oro': return `+${c.ORO_GOLD} de oro`;
    case 'contrajuego': return `más material y 2 élites · curás ${Math.round(c.CONTRA_HEAL * 100)} % y un Gambito`;
    case 'enroque': return 'un élite guarda la ficha: te salva de morir una vez';
    case 'jefe': return 'la Dama de las Criptas toma examen del acto';
  }
}

// Un azar propio de las pantallas de entre salas (no toca el de la sala): mulberry32
function rng(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const R = (s: State, k: number) => rng(s.seed * 7919 + s.dir.room * 104729 + s.run.act * 1299709 + k);
// n elegidos sin repetir, con peso
function draw<T>(r: () => number, xs: [T, number][], n: number): T[] {
  const pool = xs.filter(x => x[1] > 0), out: T[] = [];
  while (out.length < n && pool.length) {
    let v = r() * pool.reduce((a, x) => a + x[1], 0), i = 0;
    while (i < pool.length - 1 && (v -= pool[i][1]) > 0) i++;
    out.push(pool[i][0]), pool.splice(i, 1);
  }
  return out;
}

// Las puertas después de limpiar esta sala. La última sala del acto lleva al jefe; después del jefe, el acto siguiente.
export function doors(s: State, c: Cfg): Door[] {
  const r = s.run, n = r.kind === 'jefe' ? 0 : r.n, rr = R(s, 1);
  if (n >= c.ACT_ROOMS) return [{ kind: 'jefe', prize: 'jefe' }];
  const frac = s.hero.hp / s.hero.hpMax;
  const prizes = draw<Prize>(rr, [['tuerca', 3], ['gambito', gambitsLeft(s).length ? 1.4 : 0], ['tablas', 1 + 4 * Math.max(0, 0.7 - frac)], ['oro', 1]], 2);
  const out: Door[] = prizes.map(prize => ({ kind: 'sala', prize }));
  // El contrajuego: más seguido cuanto peor vas (GDD §6.3)
  if (frac < c.CONTRA_HP && rr() < 0.35 + (c.CONTRA_HP - frac) / Math.max(0.05, c.CONTRA_HP)) out.push({ kind: 'contrajuego', prize: 'contrajuego' });
  // El enroque: una vez por acto, desde la tercera sala; seguro en la última oportunidad
  else if (!r.enroqueSeen && r.enroque === 0 && n >= 2 && (rr() < 0.5 || n >= c.ACT_ROOMS - 1)) out.push({ kind: 'enroque', prize: 'enroque' });
  return out;
}

export const gambitsLeft = (s: State) => GAMBITS.filter(g => (!g.cls || g.cls === s.hero.cls) && !s.run.gambits.includes(g.id));
const tuercaOffer = (s: State) => draw(R(s, 2), TUERCAS.filter(t => !t.cls || t.cls === s.hero.cls).map(t => [t.id, 1] as [string, number]), 3);
const gambitOffer = (s: State) => draw(R(s, 3), gambitsLeft(s).map(g => [g.id, g.cls ? 1.3 : 1] as [string, number]), 2);

function heal(s: State, k: number) {
  const p = s.hero, v = Math.min(p.hpMax - p.hp, Math.round(p.hpMax * k));
  p.hp += v;
  return v;
}

export type Offer = { what: 'tuerca' | 'gambito', ids: string[], skip: boolean };
export type Claim = { offer: Offer | null, heal: number, gold: number, txt: string };
// El premio de la sala limpia (una vez): lo que se cobra solo y lo que hay que elegir. Después del jefe, además, el
// acto pasa al siguiente.
export function claim(s: State, c: Cfg): Claim {
  const r = s.run, p = s.hero, out: Claim = { offer: null, heal: 0, gold: 0, txt: '' };
  if (r.claimed || s.over !== 'clear') return out;
  r.claimed = true;
  const gOffer = (): Offer | null => { const ids = gambitOffer(s); return ids.length ? { what: 'gambito', ids, skip: true } : null; };
  switch (r.prize) {
    case 'tuerca': out.offer = { what: 'tuerca', ids: tuercaOffer(s), skip: false }; out.txt = 'Elegí una Tuerca'; break;
    case 'gambito': out.offer = gOffer(); out.txt = out.offer ? 'Elegí un Gambito (o ninguno)' : 'No quedan Gambitos'; break;
    case 'tablas': out.heal = heal(s, c.TABLAS_HEAL); out.txt = `TABLAS: +${out.heal} de vida`; break;
    case 'oro': p.gold += c.ORO_GOLD, out.gold = c.ORO_GOLD; out.txt = `ORO: +${c.ORO_GOLD}`; break;
    case 'contrajuego': out.heal = heal(s, c.CONTRA_HEAL), out.offer = gOffer(); out.txt = `CONTRAJUEGO: +${out.heal} de vida${out.offer ? ' y un Gambito' : ''}`; break;
    case 'enroque': out.txt = r.enroque > 0 ? 'Tenés la ficha de ENROQUE' : 'El élite se escapó con la ficha'; break;
    case 'jefe':
      out.heal = heal(s, 1);
      r.act++, r.won++, r.n = 0, r.enroqueSeen = false;
      out.offer = { what: 'tuerca', ids: tuercaOffer(s), skip: false };
      out.txt = `¡JAQUE MATE! Vida llena y una Tuerca`;
      break;
  }
  return out;
}

// Elegir del premio (una Tuerca o un Gambito; '' = ninguno)
export function pick(s: State, c: Cfg, what: 'tuerca' | 'gambito', id: string) {
  const r = s.run, p = s.hero;
  if (!id) return;
  if (what === 'tuerca') {
    const t = TUERCAS.find(x => x.id === id);
    if (!t) return;
    r.tuercas[id] = (r.tuercas[id] ?? 0) + 1;
    if (id === 'vida') {
      const add = Math.round((p.cls === 'caballo' ? c.C_HP : c.HP) * 0.12 * c.TUERCA_K);
      p.hpMax += add, p.hp += add;
    }
    note(s, 'b', '', `Tuerca: ${t.name}${r.tuercas[id] > 1 ? ` ×${r.tuercas[id]}` : ''}`);
  } else {
    const g = GAMBITS.find(x => x.id === id);
    if (!g || r.gambits.includes(id)) return;
    r.gambits.push(id);
    if (id === 'sacrificio') p.hpMax = Math.max(1, Math.round(p.hpMax * 0.7)), p.hp = Math.min(p.hp, p.hpMax);
    note(s, 'b', '', `Gambito: ${g.name}`);
  }
}

// TABLAS por oro (entre salas, todas las veces que alcance)
export function buy(s: State, c: Cfg): number {
  const p = s.hero;
  if (p.gold < c.BUY_COST || p.hp >= p.hpMax) return 0;
  p.gold -= c.BUY_COST;
  return heal(s, c.BUY_HEAL);
}

// Entrar por una puerta: la sala siguiente (la vida, el oro y la run siguen)
export const enter = (s: State, c: Cfg, door: Door, seed: number) => newState(c, { seed, room: s.dir.room + 1, from: s, door });

// El ENROQUE: con la ficha, morir te deja en la esquina más lejos de todo, con ENROQUE_HP de la vida e invulnerable
// 2 s (sim.ts lo llama al final del paso)
export function castle(s: State, c: Cfg): boolean {
  const r = s.run, p = s.hero, t = s.t;
  if (s.over !== 'dead' || r.enroque <= 0) return false;
  r.enroque--;
  s.over = '', s.overT = 0;
  s.ev = s.ev.filter(e => e.k !== 'dead');
  dropHeld(s, c);
  let best: [number, number] = [1.5, 1.5], bd = -1;
  for (const [x, y] of [[1.6, 1.6], [W - 1.6, 1.6], [1.6, H - 1.6], [W - 1.6, H - 1.6]] as [number, number][]) {
    if (insidePillar(x, y, p.r)) continue;
    let d = 1e9;
    for (const f of s.foes) if (grounded(f)) d = Math.min(d, dist(f.x, f.y, x, y));
    for (const sh of s.shells) d = Math.min(d, dist(sh.x, sh.y, x, y) - sh.r);
    for (const fi of s.fires) d = Math.min(d, dist(fi.x, fi.y, x, y) - fi.r);
    if (d > bd) bd = d, best = [x, y];
  }
  ev(s, 'castle', { x0: p.x, y0: p.y, x: best[0], y: best[1] });
  p.x = best[0], p.y = best[1], p.vx = p.vy = 0, p.act = A.NONE, p.actT = t, p.buf = null, p.bt = false, p.qte = -1, p.ult = [];
  p.hp = Math.max(1, Math.round(p.hpMax * c.ENROQUE_HP)), p.invT = t + sec(2), p.stopT = 0;
  s.scale = 1;
  ev(s, 'slow', { d: 0.4 });
  note(s, 'b', '!!', '¡ENROQUE! Saltaste a una esquina con media vida');
  return true;
}
