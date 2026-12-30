// ROOM SERVICE: el museo de las salas. Un vestíbulo y cuatro alas, una por región, con todas las plantillas en maqueta. Acá está el catálogo y el edificio; dibujarlo es cosa del render.
import { aConector, aDir, aMundo, REGIONES, type Castillo, type Colocado } from './castillo.ts';
import { Obra, type Caja3, type Region } from './obra.ts';
import { SUBIDAS } from './subidas.ts';
import { FIJOS, RAMAS, SELLADAS, TRAMOS, tramo, type Ficha } from './tramos.ts';
import { resta, v3, type V3 } from './vec.ts';

/** Una sala del catálogo. `ala` 0 es el vestíbulo, con las que salen en cualquier región. */
export interface Exhibida { id: string; codigo: string; ala: number; regiones: Region[]; /** Se arma también doblando para el otro lado. */ gira: boolean }
const LETRA = ['C', 'E', 'W', 'U', 'L'], FICHAS: Ficha[] = [...FIJOS.filter((f) => !f.id.startsWith('arena') && f.id !== 'cima'), ...TRAMOS, ...RAMAS, ...SELLADAS, ...FIJOS.filter((f) => f.id.startsWith('arena') || f.id === 'cima')];
export const CATALOGO: Exhibida[] = (() => { const n = [0, 0, 0, 0, 0]; let reino = 0; /* los reinos salen en todos lados: se reparten */ return FICHAS.map((f) => { const ala = f.reino || SUBIDAS.some((q) => q.id === f.id) ? 1 + (reino++ % 4) : f.regiones.length > 2 ? 0 : 1 + REGIONES.indexOf(f.regiones[0]); return { id: f.id, codigo: `${LETRA[ala]}-${String(++n[ala]).padStart(2, '0')}`, ala, regiones: f.regiones, gira: !!f.gira }; }).sort((a, b) => a.ala - b.ala || a.codigo.localeCompare(b.codigo)); })();
/** Todas las formas en que una sala puede salir en un castillo: región, giro y espejo. */
export const variantes = (s: Exhibida): { region: Region; giro: boolean; espejo: boolean }[] => s.regiones.flatMap((region) => (s.gira ? [false, true] : [false]).flatMap((giro) => [false, true].map((espejo) => ({ region, giro, espejo }))));

/** Una sala sola, como quede en un castillo con esa región, ese giro y ese espejo. */
export function sola(id: string, region?: Region, giro = false, espejo = false): Castillo {
  const f = FICHAS.find((q) => q.id === id)!, dato = tramo(giro && f.gira ? `${id}/l` : id), c: Colocado = { i: 0, id, dato, region: region ?? f.regiones[0], paso: 0, rama: -1, o: v3(), q: 0, espejo, vols: [] };
  c.vols = dato.volumenes.map((b) => enMundo(c, b)); return { semilla: 0, tramos: [c], pasos: [[0]], subida: 0, huella: [] };
}
const enMundo = (c: Colocado, b: Caja3): Caja3 => { const a = aMundo(c, b.min), d = aMundo(c, b.max); return { min: v3(Math.min(a.x, d.x), a.y, Math.min(a.z, d.z)), max: v3(Math.max(a.x, d.x), d.y, Math.max(a.z, d.z)) }; };

/** Lugar de cada maqueta: ancho, fondo y alto de lo que puede ocupar, y la mesa. */
/** El homenaje: sentado sobre una repisa arriba de la puerta del fondo. No hay escalera: se llega con gancho, cohetes, paredes o un pisotón con dropkick. */
export const HOMENAJE = v3(0, 9.6, 50.8), ANTENAS = [v3(-23, 7.4, 48), v3(23, 7.4, 48), v3(0, 12.2, 27)], /** Segundos para prender las tres desde la primera. */ CORRIDA = 22;
/** Por dónde se pasa al laboratorio, en el vestíbulo. */ export const PASO_LAB = v3(0, 0, 2.2);
export const MESA = { x: 6.6, z: 8.4, y: 0.95, ancho: 5.9, fondo: 7.7, alto: 5.6 };
const LADO = 54, FILA = 10.2, ANCHO = 27;
const mesa = (o: Obra, x: number, z: number): void => { o.caja(x, 0, z, MESA.x, 0.62, MESA.z, 'pieza').caja(x, 0.62, z, MESA.x + 0.5, MESA.y - 0.62, MESA.z + 0.5, 'viga'); };
/** Dónde va cada maqueta de un ala, en coordenadas de su sala. */
function sitios(ala: number): [number, number][] {
  const n = CATALOGO.filter((s) => s.ala === ala).length; if (!ala) return ([[1, 1], [-1, 1], [1, -1], [-1, -1]] as const).flatMap(([a, b]) => ([[10.4, 11.4], [19.8, 11.4], [19.8, 21.4], [10.4, 21.4]] as const).map(([x, z], i): [number, number, number] => [a * x, LADO / 2 + b * z, i])).sort((p, q) => +(p[2] > 2) - +(q[2] > 2)).slice(0, n).map(([x, z]) => [x, z]);
  return Array.from({ length: n }, (_, i) => [(i % 2 ? -1 : 1) * 8, 11 + Math.floor(i / 2) * FILA]);
}
function vestibulo(): Obra {
  const o = new Obra('vestibulo', 'sala'), m = LADO / 2; o.cascaron(LADO, -1, 17, LADO, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: 0, y: 0 }, { lado: 'e', c: m, y: 0 }, { lado: 'o', c: m, y: 0 }], 'reja');
  for (const [x, z] of sitios(0)) mesa(o, x, z); o.losa(HOMENAJE.x, HOMENAJE.y, HOMENAJE.z, 9, 4.4, 0.7).correr(-15, 2.4, LADO - 1.25, 16, 6, 'z').correr(15, 2.4, LADO - 1.25, 16, 6, 'z'); o.salida(0, 0, LADO).salida(m, 0, m, 1).salida(0, 0, 0, 2).salida(-m, 0, m, 3); return o.ancla([0, 13, m]).ruta([0, 0, m - 3], [0, 0, m + 6], [0, 0, LADO - 1]);
}
function ala(k: number): Obra {
  const s = sitios(k), l = 11 + (Math.ceil(s.length / 2) - 1) * FILA + 11, o = new Obra(`ala${k}`, 'pasillo'); o.cascaron(ANCHO, -1, 14, l, [{ lado: 's', c: 0, y: 0 }], 'reja'); for (const [x, z] of s) mesa(o, x, z); return o.ruta([0, 0, 2], [0, 0, l / 2], [0, 0, l - 3]);
}
/** El edificio: el vestíbulo al medio y un ala por cada puerta. */
export function edificio(): Castillo {
  const v = vestibulo().d, c0: Colocado = { i: 0, id: 'vestibulo', dato: v, region: 'viento', paso: 0, rama: -1, o: v3(), q: 0, espejo: false, vols: v.volumenes }, tramos = [c0];
  REGIONES.forEach((region, n) => { const dato = ala(n + 1).d, k = aConector(c0, v.salidas[n]), c: Colocado = { i: n + 1, id: `ala${n + 1}`, dato, region, paso: 1, rama: -1, o: v3(), q: k.q, espejo: false, vols: [] }; c.o = resta(k.p, aDir(c, dato.entradas[0].p)); c.vols = dato.volumenes.map((b) => enMundo(c, b)); tramos.push(c); });
  return { semilla: 5, tramos, pasos: [[0], [1, 2, 3, 4]], subida: 0, huella: [] };
}
export interface Puesta { sala: Exhibida; tramo: number; /** Centro de la mesa, a la altura de la tapa. */ p: V3; /** Hacia dónde queda el frente de la placa. */ yaw: number; /** Vuelta de la maqueta, para que su largo siga al de la mesa. */ q: number }
/** Cada maqueta en su lugar del mundo. La placa mira al pasillo. */
export function puestas(k: Castillo): Puesta[] {
  return k.tramos.flatMap((c) => { const s = sitios(c.i); return CATALOGO.filter((x) => x.ala === c.i).map((sala, i) => { const [x, z] = s[i], f = aDir(c, v3(x > 0 ? -1 : 1)); return { sala, tramo: c.i, p: aMundo(c, v3(x, MESA.y, z)), yaw: Math.atan2(f.x, f.z), q: c.q }; }); });
}
