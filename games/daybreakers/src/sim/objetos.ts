// Lo que hay en las salas y responde a los golpes sin pelear: el caldero explota, la tinaja guarda luz y el gong calla a todos.
import { VOLADOR, type Clave, type Enemigo } from './enemigos.ts';
import type { LienzoId } from './lienzos.ts';
import { N } from './numeros.ts';
import type { MundoConUtil } from './prestadas.ts';
import type { Partida } from './partida.ts';
import { forzar } from './presos.ts';
import { clavado, despedir } from './patada.ts';
import { dentro } from './peligros.ts';
import { maullar, sacudir } from './raros.ts';
import { dist, resta, unidad, v3, type V3 } from './vec.ts';

export const NEUTRO = new Set<Clave>(['caldero', 'tinaja', 'gong', 'ratero', 'gato', 'preso']);
/** Un golpe cualquiera a un objeto. */
export function tocar(g: Partida, en: Enemigo, tipo: string): void { if (en.k === 'caldero') estallar(g, en, tipo); else if (en.k === 'tinaja') romper(g, en); else if (en.k === 'ratero') sacudir(g, en); else if (en.k === 'gato') maullar(g, en); else if (en.k === 'preso') forzar(g, en, tipo); else sonar(g, en); }

function estallar(g: Partida, en: Enemigo, tipo: string): void {
  en.vida = 0; const p = en.centro, C = N.caldero; // uno prende al otro con un respiro en el medio: se ve la cadena
  g.trasUn(tipo === 'explosion' ? 0.11 : 0.001, () => { g.ev('caldero', { p }); for (const o of g.enemigos) if (o.vida > 0 && !o.neutro && clavado(o) && dist(o.centro, p) < C.radio + o.radio) { g.golpear(o, C.jefe, 'caldero', unidad(resta(o.centro, p))); if (o.jefe && o.vida > 0) o.aturdir(); } g.explotar(p, C.radio, C.dano); });
}
/** Hasta dónde llega lo que suelta el trasto de cada reino al romperse; 0 si es solo para quien lo rompe. */
export const TRASTO: Record<MundoConUtil, number> = { maqueta: 0, tinta: 5, ps1: 0, roja: 4.5, medianoche: 9, damero: 4.5, cuento: 0, crepusculo: 0, verde: 5.5, sol: 4.5, taller: 13 };
/** En cada reino se rompe otra cosa y pasa otra cosa: conviene mirar qué hay cerca antes de darle. */
function desparramar(g: Partida, p: V3, m: LienzoId): void {
  if (m === 'alba' || m === 'maqueta') return; const j = g.jugador, r = TRASTO[m], cerca = dist(j.centro, p) < 5, otros = r ? g.cercanosA(p, r, 10).filter((e) => !e.neutro && e.vida > 0 && e.estado !== 'nace') : [], fuera = (e: Enemigo): V3 => unidad(resta(e.centro, p));
  switch (m) {
    case 'tinta': for (const e of otros) g.golpear(e, 38, 'mancha', fuera(e)); break; case 'damero': for (const e of otros) g.golpear(e, 60, 'peligro', fuera(e)); break;
    case 'ps1': g.curar(2.5); break; case 'crepusculo': g.sumarReloj(1.2); break;
    case 'roja': for (const e of otros) if (!clavado(e)) { const u = fuera(e); despedir(e, v3(u.x * 15, 6, u.z * 15)); } g.curar(1); break;
    case 'medianoche': for (const e of otros) if (!clavado(e) && e.lanzado <= 0) { e.aturdir(); e.t = -0.7; } break;
    case 'cuento': if (cerca) { j.lanzar(v3(j.vel.x, Math.max(j.vel.y, 15), j.vel.z)); j.recargarAire(); } break;
    case 'verde': for (const e of otros) { e.arde = 3; e.ardeDano = Math.max(e.ardeDano, 12); } break;
    case 'sol': g.trasUn(0.12, () => { g.reventar(p, r, 55, 'peligro'); }); break;
    case 'taller': g.bolas = g.bolas.filter((b) => b.de !== 'enemigo' || dist(b.pos, p) > r); break;
  }
}
/** Las tinajas guardan la luz que sobró de cada tarde: devuelven un poco de tiempo y de aguante. */
function romper(g: Partida, en: Enemigo): void { const j = g.jugador, T = N.tinaja, mundo = g.mundoDe(en.tramo); en.vida = 0; g.ev('anicos', { p: en.centro, mundo, r: mundo === 'alba' ? 0 : TRASTO[mundo] }); desparramar(g, en.centro, mundo); g.sumarReloj(T.tiempo * (1 + 0.6 * j.mods.alfarero)); if (j.mods.alfarero) g.curar(1.5 * j.mods.alfarero); j.aguante = Math.min(j.cargas, j.aguante + T.aguante); }
/** El gong deja quietos a todos los que lo oyen, y a los que vuelan los baja. Después necesita dejar de vibrar. */
function sonar(g: Partida, en: Enemigo): void {
  const G = N.gong, q = g.jugador.mods.badajo; if (en.t < G.cada / (1 + 0.5 * q)) return; en.t = 0; const p = en.centro; g.ev('gong', { p, r: G.radio }); g.estilo.sumar(g, 'gong', 40);
  for (const o of g.enemigos) if (o.vida > 0 && !clavado(o) && !o.neutro && o.estado !== 'nace' && o.lanzado <= 0 && o.rendido <= 0 && dist(o.centro, p) < G.radio) { o.aturdir(); o.t = -G.aturde; if (VOLADOR.has(o.k)) o.vel.y = -6; if (q) g.golpear(o, 35 * q, 'gong', unidad(resta(o.centro, p))); }
}
/** Pasar embalado rompe las tinajas: no hay que frenar a juntarlas. */
export function atropellar(g: Partida): void { const j = g.jugador; if (j.rapidez < N.tinaja.rapidez && !j.slide) return; for (const e of g.enemigos) if (e.k === 'tinaja' && e.vida > 0 && Math.abs(e.pos.y - j.pos.y) < 1.7 && Math.hypot(e.pos.x - j.pos.x, e.pos.z - j.pos.z) < 1.35) g.golpear(e, 1, 'choque', v3(0, 1, 0)); }

/** Lugares donde un objeto se iría solo: agua que lo arrastra, viento, vapor o algo que lo golpea. */
const revuelto = (g: Partida, tramo: number, p: V3): boolean => g.lev.porTramo[tramo].some((q) => {
  switch (q.t) {
    case 'agua': case 'viento': case 'fundido': case 'vacio': return dentro(q.caja, p, 1);
    case 'cuchilla': return dist(q.c, p) < q.largo + 1.4;
    case 'vapor': case 'tambor': return Math.hypot(q.c.x - p.x, q.c.z - p.z) < q.r + 1.2;
    default: return Math.abs(q.c.x - p.x) < q.h.x + 1 && Math.abs(q.c.z - p.z) < q.h.z + 1;
  }
});
const OTRO: Record<string, { lejos: number; sale: number; sep: number; pie: number }> = { caldero: { lejos: 6, sale: 1.7, sep: 4, pie: 0.6 }, tinaja: { lejos: 3, sale: 2.6, sep: 1.1, pie: 0.4 }, gong: { lejos: 7, sale: 2.4, sep: 3, pie: 0.9 }, gato: { lejos: 9, sale: 1.5, sep: 9, pie: 0.5 }, preso: { lejos: 7, sale: 1.9, sep: 12, pie: 0.85 } };
/** Reparte `n` objetos por la sala, cerca de donde se pelea y sobre piso parejo. */
export function sembrar(g: Partida, tramo: number, n: number, k: Clave = 'caldero', az = g.azCaldero): void {
  const j = g.jugador, K = OTRO[k], l = az.baraja(g.lev.puestos[tramo].filter((p) => (p.k === 'suelo' || (p.k === 'percha' && (k === 'tinaja' || k === 'gato' || k === 'preso'))) && dist(p.p, j.pos) > K.lejos));
  const cabe = (o: V3, a: number, r: number): boolean => {
    const p = v3(o.x + Math.sin(a) * r, o.y, o.z + Math.cos(a) * r), h = g.mundo.rayo(p, v3(0, -1, 0), 1.6);
    if (!h || h.n.y < 0.95 || h.s.movil || h.s.mat === 'fragil' || !g.mundo.libre(o, p) || revuelto(g, tramo, p) || [0, 1.57, 3.14, 4.71].some((b) => { const f = g.mundo.rayo(v3(p.x + Math.sin(b) * K.pie, p.y, p.z + Math.cos(b) * K.pie), v3(0, -1, 0), 1.6); return !f || Math.abs(f.p.y - h.p.y) > 0.05; }) || g.enemigos.some((e) => e.neutro && dist(e.pos, p) < (e.k === k ? K.sep : 2.2))) return false;
    g.nacer(k, v3(p.x, h.p.y + 0.03, p.z), tramo, 0, 1).yaw = a; n--; return true;
  };
  for (const q of l) { if (n <= 0) return; const o = v3(q.p.x, q.p.y + 0.8, q.p.z), a = az.sig() * 6.283; if (!cabe(o, a, K.sale)) continue; if (k === 'tinaja') for (let i = 1; i < 3 && n > 0; i++) cabe(o, a + i * 0.5, K.sale + 0.25 * i); } // las tinajas van en grupos de hasta tres
}
