// Lo que queda entre partidas: opciones, teclas, récords y desbloqueos. Puro: recibe y devuelve datos; quien toca el disco es `abrir`.
// Todo lo que se lee puede venir roto o de otra versión: cada campo se valida por separado y lo malo vuelve a su valor inicial.
import { AYUDA_TOPE, DESPENSA, ayudaDe, casaDe, ceraDe, sinCasa } from './sim/casa.ts';
import { mote } from './sim/motes.ts';
import { KIT, type ClaseId } from './sim/clases.ts';
import { JURAMENTOS, jurar, type JuramentoId } from './sim/juramentos.ts';
import { APUNTES } from './historia.ts';
import { LIENZOS, type LienzoId } from './sim/lienzos.ts';
import type { Resumen } from './sim/partida.ts';

export const VERSION = 4, LLAVE = 'daybreakers';
/** Número de la última actualización con novedades que contar en el título. */
export const NOVEDADES = 26;
export type Accion = 'adelante' | 'atras' | 'izquierda' | 'derecha' | 'salto' | 'slide' | 'fuego' | 'alt' | 'impulso' | 'patada' | 'especial' | 'final' | 'prestado' | 'senal';
/** Se evita Ctrl a propósito: Ctrl+W cierra la pestaña. */
export const TECLAS: Record<Accion, string> = { adelante: 'KeyW', atras: 'KeyS', izquierda: 'KeyA', derecha: 'KeyD', salto: 'Space', slide: 'ControlLeft', fuego: 'Mouse0', alt: 'Mouse2', impulso: 'KeyQ', patada: 'KeyV', especial: 'KeyE', final: 'KeyF', prestado: 'KeyR', senal: 'KeyT' };
export interface Opciones { sensibilidad: number; fov: number; volumen: number; musica: number; efectos: number; calidad: number; retro: number; contorno: number; /** Tamaño de la mira. */ mira: number; sacudida: number; destellos: number; /** Cómo se ve un golpe fuerte: 0 mixto (velo en el parry, viñeta en remates y jefes), 1 viñeta de manga, 2 velo blanco. */ impacto: number; invertir: number; /** Cuándo se detiene a presentar un reino: 0 la primera vez, 1 siempre, 2 nunca. */ fichas: number; /** Pantalla completa con el teclado capturado, para que Ctrl+W no cierre la pestaña. */ atajo: number }
/** Rango permitido y valor de fábrica: [mínimo, máximo, paso, inicial]. */
export const RANGOS: Record<keyof Opciones, [number, number, number, number]> = { sensibilidad: [0.05, 3, 0.01, 1], fov: [80, 120, 1, 100], volumen: [0, 1, 0.05, 0.8], musica: [0, 1, 0.05, 0.7], efectos: [0, 1, 0.05, 0.9], calidad: [0, 3, 1, 3], retro: [0, 2, 1, 0], contorno: [0, 1, 1, 1], mira: [0.6, 1.8, 0.1, 1], sacudida: [0, 1, 0.05, 1], destellos: [0, 1, 0.05, 1], impacto: [0, 2, 1, 0], invertir: [0, 1, 1, 0], fichas: [0, 2, 1, 0], atajo: [0, 1, 1, 1] };
export interface Marca { altura: number; puntos: number; victorias: number; tiempo: number }
/** El castillo del día: lo mejor de la última fecha jugada y los días seguidos. */
export interface MarcaDia { fecha: string; puntos: number; altura: number; gano: boolean; veces: number; racha: number; mejor: number }
export interface Progreso { v: number; /** Última vez que se guardó, en milisegundos: al unir dos equipos dice cuál es el más nuevo. */ cuando: number; opciones: Opciones; teclas: Record<Accion, string>; normal: Record<ClaseId, Marca>; infinito: Record<ClaseId, Marca>; presagio: Record<ClaseId, Marca>; /** Habilidades cambiadas, por clase: secundaria y especial. */ kits: Record<ClaseId, number[]>; armas: ClaseId[]; mejoras: string[]; /** Cuántas dificultades hay abiertas. */ dificultades: number; /** Los motes que ya le puso el castillo. */ motes: string[]; aprendido: string[]; /** Reinos que ya se presentaron. */ visitados: LienzoId[]; ultima: { clase: ClaseId; arma: number; dificultad: number; infinito: boolean; presagio: boolean; juramentos: JuramentoId[] }; partidas: number; diario: MarcaDia; /** Juramentos con los que ya se mató el día. */ jurados: JuramentoId[]; /** Última actualización que el título ya contó. */ novedad: number; /** Lo anotado en el cuaderno: ver APUNTES en historia.ts. */ cuaderno: string[]; /** Cera juntada y niveles de la despensa: ver sim/casa.ts. */ cera: number; casa: number[]; /** Gente sacada de las jaulas, por reino, y los tiranos que ya cayeron alguna vez. */ libres: Partial<Record<LienzoId, number>>; tiranos: LienzoId[]; /** Derrotas seguidas en SUSURRO sin apagar a un jefe. */ tropiezos: number }

const IDS: ClaseId[] = ['cazador', 'artillera', 'pendulo', 'hilandera', 'veladora'], CANDADOS = ['ladron', 'eclipse'];
const vacia = (): Marca => ({ altura: 0, puntos: 0, victorias: 0, tiempo: 0 }), porClase = <T>(f: (c: ClaseId) => T): Record<ClaseId, T> => ({ cazador: f('cazador'), artillera: f('artillera'), pendulo: f('pendulo'), hilandera: f('hilandera'), veladora: f('veladora') });
export const nuevo = (): Progreso => ({ v: VERSION, cuando: 0, opciones: Object.fromEntries(Object.entries(RANGOS).map(([k, r]) => [k, r[3]])) as unknown as Opciones, teclas: { ...TECLAS }, normal: porClase(vacia), infinito: porClase(vacia), presagio: porClase(vacia), kits: porClase(() => [0, 0]), armas: [], mejoras: [], dificultades: 2, motes: [], aprendido: [], visitados: [], ultima: { clase: 'cazador', arma: 0, dificultad: 0, infinito: false, presagio: false, juramentos: [] }, partidas: 0, diario: { fecha: '', puntos: 0, altura: 0, gano: false, veces: 0, racha: 0, mejor: 0 }, jurados: [], novedad: NOVEDADES, cuaderno: [], cera: 0, casa: sinCasa(), libres: {}, tiranos: [], tropiezos: 0 });

/** Todos los lugares con gente adentro: el castillo y los once reinos. */ export const REINOS: readonly LienzoId[] = ['alba', ...LIENZOS];
const obj = (x: unknown): Record<string, any> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, any>) : {});
const num = (x: unknown, a: number, b: number, si: number): number => (typeof x === 'number' && Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : si);
const lista = (x: unknown, vale: (s: string) => boolean): string[] => (Array.isArray(x) ? [...new Set(x.filter((s): s is string => typeof s === 'string' && vale(s)))] : []);
/** Cada entrada lleva un guardado de esa versión a la siguiente. La 1 solo sabía de alturas del infinito y una sensibilidad suelta. */
const MIGRA: Record<number, (d: Record<string, any>) => Record<string, any>> = {
  1: (d) => ({ ...d, opciones: { ...obj(d.opciones), sensibilidad: d.sensibilidad ?? obj(d.opciones).sensibilidad }, infinito: porClase((c) => ({ ...vacia(), altura: obj(d.record)[c] })) }),
  2: (d) => ({ ...d }), // la 3 suma la Hilandera, los juramentos y el castillo del día: todo lo de antes sigue en su lugar
  3: (d) => (obj(d.teclas).slide === 'ShiftLeft' ? { ...d, teclas: { ...d.teclas, slide: 'ControlLeft' } } : { ...d }), // el deslizamiento pasó a Ctrl; quien había elegido otra tecla la conserva
};
/** Interpreta un guardado de cualquier versión. Nunca falla: con basura devuelve un progreso nuevo. */
export function leer(texto: string | null): Progreso {
  const p = nuevo(); let d: Record<string, any>; try { d = obj(JSON.parse(texto ?? 'null')); } catch { return p; }
  for (let v = num(d.v, 1, VERSION, VERSION); v < VERSION; v++) d = MIGRA[v](d);
  if (typeof d.partidas === 'number') p.novedad = Math.round(num(d.novedad, 0, NOVEDADES, 0)); // un guardado de antes todavía no se enteró; quien recién llega no tiene de qué enterarse
  p.cuando = Math.round(num(d.cuando, 0, 1e14, 0)); const o = obj(d.opciones); for (const k of Object.keys(RANGOS) as (keyof Opciones)[]) p.opciones[k] = num(o[k], RANGOS[k][0], RANGOS[k][1], RANGOS[k][3]); p.opciones.calidad = Math.round(p.opciones.calidad);
  const t = obj(d.teclas); for (const k of Object.keys(TECLAS) as Accion[]) if (typeof t[k] === 'string' && /^[A-Za-z0-9]{2,20}$/.test(t[k])) p.teclas[k] = t[k];
  if (typeof t.patada !== 'string') { const usa = new Set((Object.keys(TECLAS) as Accion[]).filter((k) => k !== 'patada' && (k !== 'prestado' || typeof t.prestado === 'string')).map((k) => p.teclas[k])); p.teclas.patada = ['KeyV', 'KeyR', 'KeyX', 'KeyG', 'Mouse1', 'KeyB', 'KeyT', 'KeyZ', 'KeyH', 'KeyN', 'KeyY', 'KeyU'].find((c) => !usa.has(c))!; } // quien guardó antes de que existiera la patada no pierde sus teclas
  if (typeof t.senal !== 'string') { const usa = new Set((Object.keys(TECLAS) as Accion[]).filter((k) => k !== 'senal' && (k !== 'prestado' || typeof t.prestado === 'string')).map((k) => p.teclas[k])); p.teclas.senal = ['KeyT', 'KeyG', 'KeyX', 'KeyZ', 'KeyB', 'KeyH', 'KeyY', 'KeyN', 'KeyU', 'KeyR', 'KeyV', 'KeyM', 'KeyJ'].find((c) => !usa.has(c))!; }
  if (typeof t.prestado !== 'string') { const usa = new Set((Object.keys(TECLAS) as Accion[]).filter((k) => k !== 'prestado').map((k) => p.teclas[k])); p.teclas.prestado = ['KeyR', 'KeyX', 'KeyG', 'KeyZ', 'KeyB', 'KeyH', 'KeyY', 'KeyN', 'KeyU', 'KeyM', 'KeyJ', 'KeyK', 'KeyL'].find((c) => !usa.has(c))!; }
  if (new Set(Object.values(p.teclas)).size < Object.keys(TECLAS).length) p.teclas = { ...TECLAS };
  for (const modo of ['normal', 'infinito', 'presagio'] as const) for (const c of IDS) { const m = obj(obj(d[modo])[c]); for (const k of ['altura', 'puntos', 'victorias', 'tiempo'] as const) p[modo][c][k] = num(m[k], 0, 1e12, 0); }
  p.armas = lista(d.armas, (s) => IDS.includes(s as ClaseId)) as ClaseId[]; p.mejoras = lista(d.mejoras, (s) => CANDADOS.includes(s)); p.dificultades = Math.round(num(d.dificultades, 2, 4, 2)); p.motes = lista(d.motes, (s) => !!mote(s)); p.aprendido = lista(d.aprendido, (s) => s.length < 20).slice(0, 40); p.partidas = Math.round(num(d.partidas, 0, 1e9, 0));
  for (const c of IDS) { const k = obj(d.kits)[c]; if (Array.isArray(k)) p.kits[c] = [KIT[c].alt[k[0]] ? k[0] : 0, KIT[c].especial[k[1]] ? k[1] : 0]; }
  p.cera = Math.round(num(d.cera, 0, 1e7, 0)); p.casa = casaDe(d.casa); p.tropiezos = ayudaDe(d.tropiezos);
  for (const l of REINOS) { const k = Math.round(num(obj(d.libres)[l], 0, 1e6, 0)); if (k) p.libres[l] = k; } p.tiranos = lista(d.tiranos, (s) => REINOS.includes(s as LienzoId)) as LienzoId[];
  p.cuaderno = lista(d.cuaderno, (s) => APUNTES.has(s)); p.visitados = lista(d.visitados, (s) => LIENZOS.includes(s as Exclude<LienzoId, 'alba'>)) as LienzoId[];
  const u = obj(d.ultima); if (IDS.includes(u.clase)) p.ultima = { clase: u.clase, arma: u.arma === 1 && p.armas.includes(u.clase) ? 1 : 0, dificultad: Math.round(num(u.dificultad, 0, p.dificultades - 1, 0)), infinito: u.infinito === true, presagio: u.presagio === true && u.infinito !== true, juramentos: [] }; p.ultima.juramentos = jurar(lista(u.juramentos, () => true)); p.jurados = lista(d.jurados, (s) => JURAMENTOS.some((j) => j.id === s)) as JuramentoId[];
  const q = obj(d.diario); if (typeof q.fecha === 'string' && FECHA.test(q.fecha)) { const racha = Math.round(num(q.racha, 1, 1e5, 1)); p.diario = { fecha: q.fecha, puntos: num(q.puntos, 0, 1e12, 0), altura: num(q.altura, 0, 1e6, 0), gano: q.gano === true, veces: Math.round(num(q.veces, 1, 1e6, 1)), racha, mejor: Math.round(num(q.mejor, racha, 1e5, racha)) }; } return p;
}
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
/** La fecha anterior a una, las dos como «2026-01-31». */
export const ayer = (f: string): string => { const [a, m, d] = f.split('-').map(Number); return new Date(Date.UTC(a, m - 1, d - 1)).toISOString().slice(0, 10); };
/** Días seguidos jugados hasta hoy; si ayer se faltó, se cortó. */
export const rachaDe = (p: Progreso, hoy: string): number => (p.diario.fecha === hoy || p.diario.fecha === ayer(hoy) ? p.diario.racha : 0);
/** Compra un nivel de la despensa. Devuelve si alcanzó. */
export function comprar(p: Progreso, i: number): boolean { const d = DESPENSA[i], c = d?.costos[p.casa[i]]; if (c === undefined || p.cera < c) return false; p.cera -= c; p.casa[i]++; return true; }
/** Lo que la casa presta en la próxima subida: solo a quien juega en SUSURRO. */
export const prestadas = (p: Progreso): number => (p.ultima.dificultad === 0 && !p.ultima.infinito && !p.ultima.presagio ? p.tropiezos : 0);
/** Guarda el mote de esta subida. Devuelve si es la primera vez. */
export function apodar(p: Progreso, id: string): boolean { if (p.motes.includes(id)) return false; p.motes.push(id); return true; }
/** Si al entrar a un reino hay que detenerse a contarlo. */
export const tocaFicha = (p: Progreso, l: LienzoId): boolean => l !== 'alba' && (p.opciones.fichas === 1 || (p.opciones.fichas === 0 && !p.visitados.includes(l)));
export interface Novedad { t: 'arma' | 'mejora' | 'dificultad' | 'record' | 'diario' | 'juramento' | 'tirano'; id: string }
/** Anota una partida terminada y devuelve lo que se ganó con ella. */
export function anotar(p: Progreso, r: Resumen): Novedad[] {
  const n: Novedad[] = [], m = p[r.infinito ? 'infinito' : r.presagio ? 'presagio' : 'normal'][r.clase], gano = r.fin === 'gano'; p.partidas++; p.cera += ceraDe(r); for (const l of REINOS) { const k = r.gente[l]; if (k) p.libres[l] = (p.libres[l] ?? 0) + k; } for (const l of r.caidos) if (!p.tiranos.includes(l)) { p.tiranos.push(l); n.push({ t: 'tirano', id: l }); } if (r.dificultad === 0 && !r.infinito && !r.presagio) p.tropiezos = r.jefes ? Math.max(0, p.tropiezos - 2) : Math.min(AYUDA_TOPE, p.tropiezos + 1);
  if (r.infinito ? r.altura > m.altura && r.altura > 5 : gano && (!m.victorias || r.puntaje > m.puntos)) n.push({ t: 'record', id: r.clase }); m.altura = Math.max(m.altura, r.altura); m.puntos = Math.max(m.puntos, r.puntaje); if (gano) { m.victorias++; m.tiempo = m.tiempo ? Math.min(m.tiempo, r.t) : r.t; }
  if (r.jefes >= 1 && !p.armas.includes(r.clase)) { p.armas.push(r.clase); n.push({ t: 'arma', id: r.clase }); }
  const abre = (id: string, si: boolean): void => { if (si && !p.mejoras.includes(id)) { p.mejoras.push(id); n.push({ t: 'mejora', id }); } }; abre('ladron', r.jefes >= 2); abre('eclipse', gano || (r.infinito && r.altura >= 200));
  if (gano && !r.infinito) for (const j of r.juramentos) if (!p.jurados.includes(j)) { p.jurados.push(j); n.push({ t: 'juramento', id: j }); }
  if (r.diario) { const q = p.diario, nueva = q.fecha !== r.diario; if (nueva) { const racha = q.fecha === ayer(r.diario) ? q.racha + 1 : 1; p.diario = { fecha: r.diario, puntos: r.puntaje, altura: r.altura, gano, veces: 1, racha, mejor: Math.max(q.mejor, racha) }; } else { if (r.puntaje > q.puntos) n.push({ t: 'diario', id: r.diario }); q.puntos = Math.max(q.puntos, r.puntaje); q.altura = Math.max(q.altura, r.altura); q.gano ||= gano; q.veces++; } }
  const d = gano ? (r.dificultad >= 2 ? 4 : 3) : 2; if (d > p.dificultades) { p.dificultades = d; n.push({ t: 'dificultad', id: String(d - 1) }); } return n;
}
/** Puente con el disco. Si el navegador no deja guardar, se juega igual. */
export function abrir(disco: () => Pick<Storage, 'getItem' | 'setItem'>): { p: Progreso; guardar: () => void } {
  let p = nuevo(); try { p = leer(disco().getItem(LLAVE)); } catch { /* sin permiso para leer: progreso nuevo */ } return { p, guardar: () => { try { p.cuando = Date.now(); disco().setItem(LLAVE, JSON.stringify(p)); } catch { /* lleno o bloqueado */ } } };
}
