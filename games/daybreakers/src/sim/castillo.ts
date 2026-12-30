// El castillo-árbol: elige tramos con semilla, los une por sus conectores sin que se pisen y levanta el mundo.
import type { LienzoId } from './lienzos.ts';
import { rellenar } from './relleno.ts';
import { andamiar } from './actos.ts';
import { Azar } from './azar.ts';
import { Mundo, type Solido } from './colision.ts';
import { amueblar, encarnar, type Mueble } from './cuerpos.ts';
import { PUERTA, type Adorno, type Caja3, type Conector, type Disco, type Hito, type PeligroDato, type Puesto, type Region, type Tipo, type TramoDato } from './obra.ts';
import { INICIOS, FIJOS, RAMA, RAMAS, TRAMOS, formas, tramo, type Ficha } from './tramos.ts';
import { colgarBarra, type Barra } from './barras.ts';
import { enRiel, tender, type Riel } from './rieles.ts';
import type { Sello } from './sellos.ts';
import { largo, mas, por, resta, suma, unidad, v3, type V3 } from './vec.ts';

export interface Colocado { i: number; id: string; dato: TramoDato; region: Region; paso: number; rama: number; o: V3; q: number; espejo: boolean; vols: Caja3[]; /** De qué reino es, cuando no lo decide el turno. */ lienzo?: LienzoId }
export interface Castillo {
  semilla: number; tramos: Colocado[];
  /** El recorrido: cada paso tiene un tramo, o dos cuando hay que elegir rama. */
  pasos: number[][];
  subida: number; // parte del recorrido que es subida, 0..1
  /** Castillo infinito: por dónde sigue, cuántas veces brotó y la silueta liviana de lo que ya se soltó. */
  brote?: Brote; huella: Pick<Colocado, 'i' | 'region' | 'vols'>[];
}
/** `listo`: el brote que viene, ya colocado cuando se probó que había lugar; así no se busca dos veces. */
export interface Brote { sal: Conector; n: number; region: Region; listo?: { vuelta: number; tramos: Colocado[]; pasos: number[][]; b: Brote } }
export const REGIONES: Region[] = ['fragua', 'viento', 'temple', 'filo'];

const giro = (p: V3, q: number): V3 => { switch (((q % 4) + 4) % 4) { case 1: return v3(p.z, p.y, -p.x); case 2: return v3(-p.x, p.y, -p.z); case 3: return v3(-p.z, p.y, p.x); default: return v3(p.x, p.y, p.z); } };
export const aDir = (c: Pick<Colocado, 'q' | 'espejo'>, p: V3): V3 => giro(c.espejo ? v3(-p.x, p.y, p.z) : p, c.q);
export const aMundo = (c: Pick<Colocado, 'q' | 'espejo' | 'o'>, p: V3): V3 => suma(aDir(c, p), c.o);
const aCaja = (c: Pick<Colocado, 'q' | 'espejo' | 'o'>, b: Caja3): Caja3 => { const a = aMundo(c, b.min), d = aMundo(c, b.max); return { min: v3(Math.min(a.x, d.x), a.y, Math.min(a.z, d.z)), max: v3(Math.max(a.x, d.x), d.y, Math.max(a.z, d.z)) }; };
export const aConector = (c: Pick<Colocado, 'q' | 'espejo' | 'o'>, k: Conector): Conector => ({ p: aMundo(c, k.p), q: (c.q + (c.espejo ? (4 - k.q) % 4 : k.q)) % 4 });
export const seTocan = (a: Caja3, b: Caja3, m = 0.05): boolean => a.min.x < b.max.x - m && a.max.x > b.min.x + m && a.min.y < b.max.y - m && a.max.y > b.min.y + m && a.min.z < b.max.z - m && a.max.z > b.min.z + m;

/** Largo de una ruta y cuánto de ella es subida. */
export function medir(r: Hito[]): { total: number; sube: number } {
  let total = 0, sube = 0; for (let i = 1; i < r.length; i++) { const d = resta(r[i].p, r[i - 1].p), l = largo(d); total += l; if (d.y > l * 0.12) sube += l; } return { total, sube };
}

const ARENA: Record<Region, string> = { fragua: 'arenaAltaFragua', viento: 'arenaAltaViento', temple: 'arenaAltaTemple', filo: 'arenaAltaFilo' };
interface Plan { region: Region; hueco: Hueco }
type Hueco = { clase: 'suelto'; op: string[] } | { clase: 'fijo'; id: string } | { clase: 'rama'; a: string; b: string };
/** Qué tramos lleva cada región, cumpliendo las reglas de variedad. */
function planear(az: Azar): Plan[] {
  const plan: Plan[] = [], usados = new Set<string>();
  let previo: Tipo = 'pasillo';
  const tipo = (f: Ficha): Tipo => tramo(f.id).tipo;
  for (const [ri, region] of REGIONES.entries()) {
    const pon = (hueco: Hueco): void => { plan.push({ region, hueco }); };
    if (ri === 0) pon({ clase: 'fijo', id: az.de(INICIOS) });
    const pool = TRAMOS.filter((f) => f.regiones.includes(region)); let elegidos: Ficha[] = [], cola: Ficha | undefined;
    for (let intento = 0; ; intento++) {
      if (intento > 4000) throw new Error(`La región ${region} no tiene combinación válida`);
      // dos de cada cuatro lugares son reinos (aldeas, cuevas, islas…) y el resto, salas; primero los que todavía no salieron, y si con esos no se arma, cualquiera
      const nuevos = (reino: boolean): Ficha[] => az.baraja(pool.filter((f) => !!f.reino === reino && (intento > 1200 || !usados.has(f.id)))), r = nuevos(true), a = nuevos(false), s = az.baraja([...r.slice(0, 2), ...a.slice(0, 4 - Math.min(2, r.length))]); cola = a[4];
      const ts = s.map(tipo), todos = [previo, ...ts];
      if (todos.some((t, i) => i > 0 && t === todos[i - 1])) continue;
      if (todos.some((t, i) => t === 'ducto' && i + 1 < todos.length && todos[i + 1] !== 'sala')) continue; // del ducto se sale a una sala que se abre de golpe
      if (ts[3] === 'sala' || !ts.includes('sala') || !s.some((f) => tramo(f.id).exterior || tramo(f.id).tipo === 'puente')) continue;
      if (!cola || tipo(cola) === 'sala' || new Set([...ts, tipo(cola), 'sala']).size < 5) continue;
      elegidos = s; break;
    }
    const [a, b] = az.baraja(RAMAS), corte = az.baraja([2, 3, 4]).find((n) => n === 4 || (tipo(elegidos[n - 1]) !== 'sala' && tipo(elegidos[n]) !== 'sala'))!; // el camino se parte en un lugar distinto cada vez; la horqueta y el nudo ya son salas y no se pegan a otra
    for (const [i, f] of elegidos.entries()) { if (i === corte) pon({ clase: 'rama', a: a.id, b: b.id }); pon({ clase: 'suelto', op: [f.id] }); usados.add(f.id); }
    if (corte === 4) pon({ clase: 'rama', a: a.id, b: b.id });
    pon({ clase: 'suelto', op: [cola!.id] }); usados.add(cola!.id);
    pon({ clase: 'fijo', id: ARENA[region] }); previo = 'sala';
    if (region === 'filo') { pon({ clase: 'suelto', op: az.baraja(['vaina', 'hojas', 'caida']).filter((id) => tramo(id).tipo !== 'puente') }); pon({ clase: 'fijo', id: 'cima' }); }
  }
  return plan;
}

/** Coloca un plan a partir de un conector, sin pisar nada de lo que ya está. Devuelve la salida, o null si no cupo (y deja todo como estaba). */
function crecer(az: Azar, plan: Plan[], tramos: Colocado[], pasos: number[][], desde: Conector, meta?: V3, /** Sin exteriores: cuando el lugar no alcanza. */ encerrar = false): Conector | null {
  let gasto = 0, sal = desde;
  const cabe = (vs: Caja3[]): boolean => vs.every((v) => tramos.every((t) => t.vols.every((w) => !seTocan(v, w))));
  const armar = (id: string, k: Conector, espejo: boolean, region: Region, rama = -1): Colocado => { const c: Colocado = { i: 0, id: id.split('/')[0], dato: tramo(id), region, paso: 0, rama, o: v3(), q: k.q, espejo, vols: [] }; c.o = resta(k.p, aDir(c, c.dato.entradas[0].p)); c.vols = c.dato.volumenes.map((b) => aCaja(c, b)); return c; };
  const poner = (cs: Colocado[]): void => { for (const c of cs) { c.i = tramos.length; c.paso = pasos.length; tramos.push(c); } pasos.push(cs.map((c) => c.i)); };
  const quitar = (n: number): void => { while (pasos.length > n) { tramos.length -= pasos.pop()!.length; } };
  // la Fragua crece pegada al pilar, el Viento gira alrededor a lo lejos, el Temple empieza a volver y el Filo vuelve sobre el centro
  const nota = (region: Region, k: Conector): number => { const f = giro(v3(0, 0, 60), k.q), r = Math.hypot(k.p.x + f.x, k.p.z + f.z); if (meta) return Math.hypot(k.p.x + f.x - meta.x, k.p.z + f.z - meta.z) * 0.03 + az.sig() * 1.2; return (region === 'fragua' ? r * 0.03 : region === 'viento' ? Math.abs(r - 130) * 0.03 : region === 'temple' ? Math.abs(r - 90) * 0.03 : r * 0.03) + az.sig() * 1.6; };
  const seguir = (n: number, k: Conector): boolean => {
    if (n === plan.length) { sal = k; return true; }
    if (++gasto > (meta ? 120 : 350)) return false;
    const { region, hueco } = plan[n], base = pasos.length;
    if (hueco.clase === 'rama') {
      for (const cruza of az.baraja([false, true])) {
        const h = armar('horqueta', k, false, region); if (!cabe(h.vols)) return false;
        const s = h.dato.salidas.map((c) => aConector(h, c));
        const rs = [cruza ? hueco.b : hueco.a, cruza ? hueco.a : hueco.b].map((id, i) => armar(id, s[i], az.sig() < 0.5, region, i));
        if (!cabe([...rs[0].vols, ...rs[1].vols])) return false;
        const salidas: { nd: Colocado; s: Conector; f: number }[] = [];
        for (const id of formas('nudo')) for (const espejo of [false, true]) {
          const nd = armar(id, { p: v3(), q: h.q }, espejo, region); nd.o = aMundo(h, v3(0, h.dato.salidas[0].p.y + RAMA.y, 40 + RAMA.largo)); nd.vols = nd.dato.volumenes.map((b) => aCaja(nd, b));
          if (cabe(nd.vols)) { const sal = aConector(nd, nd.dato.salidas[0]); salidas.push({ nd, s: sal, f: nota(region, sal) }); }
        }
        for (const { nd, s: sal } of salidas.sort((a, b) => a.f - b.f)) { poner([h]); poner(rs); poner([nd]); if (seguir(n + 1, sal)) return true; quitar(base); }
      }
      return false;
    }
    const ops: { c: Colocado; f: number; s: Conector }[] = [];
    for (const id of (hueco.clase === 'fijo' ? [hueco.id] : hueco.op).flatMap(formas)) for (const espejo of [false, true]) { let c = armar(id, k, espejo, region); if (!cabe(c.vols) || (encerrar && (c.vols.length > 1 || c.dato.desvios.length))) { if (c.vols.length < 2 && !c.dato.desvios.length) continue; c = armar(id.includes('/') ? `${id}i` : `${id}/i`, k, espejo, region); if (!cabe(c.vols)) continue; } const s = aConector(c, c.dato.salidas[0]); ops.push({ c, s, f: nota(region, s) }); }
    ops.sort((a, b) => a.f - b.f);
    for (const { c, s } of ops) { poner([c]); if (seguir(n + 1, s)) return true; quitar(base); }
    return false;
  };
  return seguir(0, desde) ? sal : null;
}

/** Hasta dónde se puede alejar un tramo de la raíz, en metros. */
const LEJOS = 900;
export function generar(semilla: number): Castillo {
  for (let vuelta = 0; vuelta < 90; vuelta++) {
    const az = new Azar(semilla * 977 + vuelta * 7919 + 13), plan = planear(az), tramos: Colocado[] = [], pasos: number[][] = [];
    if (!crecer(az, plan, tramos, pasos, { p: v3(), q: az.entero(4) })) continue;
    if (tramos.some((t) => Math.hypot(t.o.x, t.o.z) > LEJOS) || tramos[tramos.length - 1].o.y < 70) continue; // todo cerca del pilar: así se ve el castillo entero desde cualquier rama, y siempre termina alto
    let total = 0, sube = 0; for (const t of tramos) for (const r of t.dato.rutas) { const m = medir(r); total += m.total; sube += m.sube; }
    if (sube / total > 0.66) continue;
    return { semilla, tramos, pasos, subida: sube / total, huella: [] };
  }
  throw new Error(`La semilla ${semilla} no dio un castillo válido`);
}
/** Un castillo de un solo tramo, para probarlo aislado. */
export function suelto(id: string): Castillo {
  const dato = tramo(id), c: Colocado = { i: 0, id, dato, region: [...TRAMOS, ...RAMAS, ...FIJOS].find((f) => f.id === id.split('/')[0])?.regiones[0] ?? 'fragua', paso: 0, rama: -1, o: v3(), q: 0, espejo: false, vols: dato.volumenes };
  return { semilla: 0, tramos: [c], pasos: [[0]], subida: 0, huella: [] };
}

// ── Infinito ──
/** Qué región toca en cada brote: las cuatro antes de repetir, y nunca dos iguales seguidas. Así los ocho jefes salen antes de que vuelva uno. */
export function regionDe(semilla: number, n: number): Region {
  const bolsa = (k: number): Region[] => new Azar(semilla * 613 + k * 7919 + 5).baraja(REGIONES), k = Math.floor(n / 4), l = bolsa(k);
  if (k ? bolsa(k - 1).at(-1) === l[0] : l[0] === 'filo') [l[0], l[1], l[2]] = [l[1], l[2], l[0]]; return l[n % 4]; // solo se corren los tres primeros: el último queda fijo y la bolsa siguiente se calcula sola
}
/** Cinco pasos más: cuatro tramos (o uno y una bifurcación) y la torre de un jefe. */
function planBrote(az: Azar, region: Region, conRama: boolean): Plan[] {
  const baja = az.sig() < 0.3, pool = TRAMOS.filter((f) => f.regiones.includes(region) && (baja || f.id !== 'caida')), pon = (hueco: Hueco): Plan => ({ region, hueco });
  if (conRama) { const l = pool.filter((f) => tramo(f.id).tipo !== 'sala' && tramo(f.id).tipo !== 'ducto'), [a, b] = az.baraja(RAMAS); return [pon({ clase: 'suelto', op: az.baraja(l.map((f) => f.id)) }), pon({ clase: 'rama', a: a.id, b: b.id }), pon({ clase: 'fijo', id: ARENA[region] })]; }
  for (;;) { const s = az.baraja([...az.baraja(pool.filter((f) => f.reino)).slice(0, 2), ...az.baraja(pool.filter((f) => !f.reino)).slice(0, 2)]), t = s.map((f) => tramo(f.id).tipo); if (s.length < 4 || t[0] === 'sala' || t[3] === 'sala' || t.some((x, i) => i > 0 && (x === t[i - 1] || (t[i - 1] === 'ducto' && x !== 'sala')))) continue; return [...s.map((f) => pon({ clase: 'suelto', op: [f.id] })), pon({ clase: 'fijo', id: ARENA[region] })]; }
}
/** Lo menos que tiene que subir cada brote, en metros: el infinito se mide en altura y no puede andar en llano. */
const SUBE_MIN = 14;
/** Hace crecer un castillo infinito y devuelve los tramos nuevos. */
export function brotar(k: Castillo): Colocado[] {
  const B = k.brote!, L = B.listo, ini = k.tramos.length, p0 = k.pasos.length;
  const giroDe = (n: number): V3 => v3(Math.sin(n * 0.42) * 190, 0, Math.cos(n * 0.42) * 190); // trepa en hélice: cuando vuelve a pasar por un lugar, lo de abajo ya se soltó
  const probar = (b: Brote, vuelta: number): Brote | null => { const az = new Azar(k.semilla * 977 + b.n * 104729 + vuelta * 7919 + 77), plan = planBrote(az, regionDe(k.semilla, b.n), b.n % 2 === 1), sal = crecer(az, plan, k.tramos, k.pasos, b.sal, giroDe(b.n + 1), vuelta > 24); return sal && { sal, n: b.n + 1, region: plan[0].region }; };
  const volver = (tramos: number, pasos: number): void => { k.tramos.length = tramos; k.pasos.length = pasos; };
  for (let vuelta = L?.vuelta ?? 0; vuelta < 400; vuelta++) {
    let b: Brote | null; if (L && vuelta === L.vuelta) { k.tramos.push(...L.tramos); k.pasos.push(...L.pasos); b = L.b; } else b = probar(B, vuelta); if (!b) continue; if (vuelta < 120 && b.sal.p.y < B.sal.p.y + SUBE_MIN) { volver(ini, p0); continue; } const t1 = k.tramos.length, p1 = k.pasos.length; let sigue = false; // solo vale si desde ahí se puede seguir creciendo
    for (let v = 0; v < 8 && !sigue; v++) { const q = probar(b, v); if (q) { sigue = true; b = { ...b, listo: { vuelta: v, tramos: k.tramos.slice(t1), pasos: k.pasos.slice(p1), b: q } }; } } volver(t1, p1); if (sigue) { k.brote = b; return k.tramos.slice(ini); } volver(ini, p0);
  }
  throw new Error(`El castillo ${k.semilla} no pudo seguir creciendo tras ${B.n} brotes`);
}
export function infinito(semilla: number): Castillo {
  const az = new Azar(semilla * 977 + 5), tramos: Colocado[] = [], pasos: number[][] = [], sal = crecer(az, [{ region: 'fragua', hueco: { clase: 'fijo', id: az.de(INICIOS) } }], tramos, pasos, { p: v3(), q: az.entero(4) })!;
  const k: Castillo = { semilla, tramos, pasos, subida: 0, huella: [], brote: { sal, n: 0, region: 'filo' } }; brotar(k); brotar(k); return k;
}
const HUELLA = 140;
/** Olvida los tramos anteriores a un paso: de ellos solo queda una silueta para el mapa. Devuelve sus índices. */
export function podar(k: Castillo, L: Levantado, antes: number): Set<number> {
  const fuera = new Set<number>(); k.tramos.forEach((c) => { if (c.paso < antes) fuera.add(c.i); }); if (!fuera.size) return fuera;
  for (const i of fuera) { const c = k.tramos[i]; k.huella.push({ i, region: c.region, vols: [c.vols[0]] }); delete k.tramos[i]; delete k.pasos[c.paso]; delete L.porTramo[i]; delete L.puestos[i]; delete L.pisos[i]; delete L.rutas[i]; }
  if (k.huella.length > HUELLA) k.huella.splice(0, k.huella.length - HUELLA); const queda = (x: { tramo: number }): boolean => !fuera.has(x.tramo);
  L.mundo.podar(fuera); L.puertas = L.puertas.filter(queda); L.discos = L.discos.filter(queda); L.anclas = L.anclas.filter(queda); L.rieles = L.rieles.filter(queda); L.barras = L.barras.filter(queda); L.adornos = L.adornos.filter(queda); L.altares = L.altares.filter(queda); L.muebles = L.muebles.filter(queda); const primero = Math.min(...k.tramos.filter(Boolean).map((c) => c.paso)); for (const p of L.puertas) if (p.atras && k.tramos[p.tramo].paso === primero) p.solido.on = true; L.sellos = L.sellos.filter(queda); return fuera;
}

export type Peligro = { tramo: number; solido?: Solido } & (
  | { t: 'fundido' | 'vacio'; caja: Caja3 }
  | { t: 'viento'; caja: Caja3; dir: V3; vel: number; /** Columna de un andamio: no sopla hasta su acto. */ acto?: number; quieto?: boolean }
  /** Plataforma colgada: baja `rec` desde el techo al empezar su acto y se queda. */
  | { t: 'andamio'; c: V3; h: V3; rec: number; y: number; k: number; on: boolean; acto: number; /** Ya trae lo suyo encima. */ lleno?: boolean }
  /** Compuerta de una torre: cerrada se pisa, abierta (`on`) deja pasar. `k`: cuánto lleva corrida. */
  | { t: 'compuerta'; piso: number; c: V3; h: V3; on: boolean; k: number }
  | { t: 'prensa'; c: V3; h: V3; recorrido: number; periodo: number; fase: number; y: number; baja: boolean; avisa: number }
  | { t: 'cuchilla'; c: V3; u: V3; w: V3; largo: number; vel: number; fase: number; vaiven: number; punta: V3 }
  | { t: 'fragil'; c: V3; h: V3; pisada: number; rota: number }
  | { t: 'agua'; caja: Caja3; baja: number; dir: V3; vel: number; y: number }
  | { t: 'tambor'; c: V3; r: number; vel: number; /** Segundos desde el último golpe. */ toca: number; /** Si no es un tambor sino algo del paisaje que rebota: con qué medidas y hacia dónde mira. */ forma?: 'hongo' | 'toldo'; tam?: V3; yaw?: number }
  | { t: 'vapor'; c: V3; r: number; alto: number; periodo: number; fase: number; vel: number; on: boolean; avisa: number }
  | { t: 'flota'; c: V3; h: V3; rec: number; y: number });
export interface Puerta { tramo: number; solido: Solido; p: V3; q: number; /** Cierra la entrada, no la salida: baja cuando el castillo sin fin suelta lo que había detrás. */ atras?: boolean }
export interface DiscoVivo extends Disco { tramo: number; id: number; tomado: boolean; /** Se le cayó a un jefe: vale aunque sea OMEN, y no vuelve al despertar. */ sol?: boolean }
/** Donde se cambia tiempo por una mejora. */
export interface Altar { tramo: number; p: V3; usado: boolean }
/** El castillo ya en coordenadas de mundo: sólidos, peligros y todo lo que la partida consulta por tramo. */
export interface Levantado { mundo: Mundo; porTramo: Peligro[][]; puertas: Puerta[]; discos: DiscoVivo[]; puestos: Puesto[][]; /** En una torre, los puestos de todos los pisos: `puestos` tiene los de ahora. */ pisos: Record<number, Puesto[]>; rutas: Hito[][][]; anclas: { p: V3; tramo: number }[]; rieles: Riel[]; barras: Barra[]; adornos: { a: Adorno; tramo: number }[]; altares: Altar[]; sellos: Sello[]; muebles: Mueble[]; ids: number; /** Castillo sin fin: cada sala lleva su reja de atrás. */ infinito?: boolean }

export function levantar(k: Castillo, pinta: (i: number) => LienzoId = () => 'alba'): Levantado {
  const L: Levantado = { mundo: new Mundo(), porTramo: [], puertas: [], discos: [], puestos: [], pisos: {}, rutas: [], anclas: [], rieles: [], barras: [], adornos: [], altares: [], sellos: [], muebles: [], ids: 0, infinito: !!k.brote }; for (const c of k.tramos) alzar(L, c, pinta(c.i), k.semilla); return L;
}
const X = v3(1), Y = v3(0, 1), Z = v3(0, 0, 1);
/** Recorta el barrido de una cuchilla a lo que la sala deja libre: primero abre menos el vaivén y, si no alcanza, acorta la hoja. */
function despejar(m: Mundo, p: Extract<Peligro, { t: 'cuchilla' }>): void {
  const libre = (a: number): number => { const d = unidad(mas(por(p.u, Math.sin(a)), p.w, Math.cos(a))), g = m.rayo(mas(p.c, d, 1.2), d, p.largo - 1.2, 0.2); return g ? g.t + 1.2 : Infinity; };
  if (p.vaiven) { let a = 0; while (a < p.vaiven && libre(a) === Infinity && libre(-a) === Infinity) a += 0.01; if (a < p.vaiven) p.vaiven = Math.max(p.vaiven * 0.6, a - 0.07); }
  const tope = p.vaiven || Math.PI; let l = Infinity; for (let i = -120; i <= 120; i++) l = Math.min(l, libre((tope * i) / 120)); if (l < Infinity) p.largo = l - 0.3;
}
/** Cuánto puede subir una pieza de medias `h` puesta en `c` antes de dar con piedra. */
function subida(m: Mundo, c: V3, h: V3, tope: number): number { let l = tope; for (const x of [-0.9, 0, 0.9]) for (const z of [-0.9, 0, 0.9]) { const g = m.rayo(v3(c.x + x * h.x, c.y + h.y + 0.02, c.z + z * h.z), Y, tope); if (g) l = Math.min(l, g.t - 0.08); } return l; }
/** Suma un tramo al mundo levantado. */
export function alzar(L: Levantado, c: Colocado, mundoDe: LienzoId = 'alba', semilla = 0): void {
  const mundo = L.mundo; L.porTramo[c.i] = [];
  const d = c.dato, impar = c.q % 2 === 1, hh = (h: V3): V3 => (impar ? v3(h.z, h.y, h.x) : { ...h }), M = (p: V3): V3 => aMundo(c, p), D = (p: V3): V3 => aDir(c, p);
  for (const s of d.solidos) mundo.agregar({ c: M(s.c), ejes: [D(s.ejes[0]), D(s.ejes[1]), D(s.ejes[2])], h: s.h, mat: s.mat, tramo: c.i, casco: s.casco?.map(M) });
  for (const p of d.peligros as PeligroDato[]) {
    let w: Peligro;
    if (p.t === 'cuchilla') w = { t: 'cuchilla', tramo: c.i, c: M(p.c), u: D(p.eje === 'x' ? Z : X), w: D(p.eje === 'y' ? Z : v3(0, -1)), largo: p.largo, vel: p.vel, fase: p.fase, vaiven: p.vaiven, punta: v3() }, despejar(mundo, w);
    else if (p.t === 'viento') w = { t: 'viento', tramo: c.i, caja: aCaja(c, p.caja), dir: D(p.dir), vel: p.vel, ...(p.acto ? { acto: p.acto, quieto: true } : {}) };
    else if (p.t === 'prensa') { const cc = M(p.c), h = hh(p.h), rec = subida(mundo, cc, h, p.recorrido); w = { t: 'prensa', tramo: c.i, c: cc, h, recorrido: rec, periodo: p.periodo, fase: p.fase, y: rec, baja: false, avisa: 0, solido: mundo.agregar({ c: cc, ejes: [X, Y, Z], h, mat: 'prensa', tramo: c.i, recorrido: v3(0, rec) }) }; }
    else if (p.t === 'fragil') { const cc = M(p.c), h = hh(p.h); w = { t: 'fragil', tramo: c.i, c: cc, h, pisada: 0, rota: 0, solido: mundo.agregar({ c: cc, ejes: [X, Y, Z], h, mat: 'fragil', tramo: c.i }) }; }
    else if (p.t === 'agua') w = { t: 'agua', tramo: c.i, caja: aCaja(c, p.caja), baja: p.baja + c.o.y, dir: D(p.dir), vel: p.vel, y: p.baja + c.o.y };
    else if (p.t === 'tambor') w = { ...p, tramo: c.i, c: M(p.c), toca: 9 };
    else if (p.t === 'vapor') w = { ...p, tramo: c.i, c: M(p.c), on: false, avisa: 0 };
    else if (p.t === 'compuerta') { const cc = M(p.c), h = hh(p.h); w = { t: 'compuerta', tramo: c.i, piso: p.piso, c: cc, h, on: false, k: 0, solido: mundo.agregar({ c: cc, ejes: [X, Y, Z], h, mat: 'prensa', tramo: c.i }) }; }
    else if (p.t === 'flota') { const cc = M(p.c), h = hh(p.h); w = { t: 'flota', tramo: c.i, c: cc, h, rec: p.rec, y: 0, solido: mundo.agregar({ c: cc, ejes: [X, Y, Z], h, mat: 'prensa', tramo: c.i, recorrido: v3(0, p.rec) }) }; }
    else w = { t: p.t, tramo: c.i, caja: aCaja(c, p.caja) };
    L.porTramo[c.i].push(w);
  }
  for (const r of d.retos ?? []) for (const w of rellenar(mundo, c.i, { a: M(r.a), b: M(r.b), w: r.w, baja: r.baja }, mundoDe)) { if (w.t === 'cuchilla') despejar(mundo, w); L.porTramo[c.i].push(w); }
  // la primera sala no tiene nada detrás: el hueco de la entrada se tapia, del mismo grueso que el muro
  if (c.i === 0) for (const e of d.entradas) if (d.huecos.some((h) => h.lado === 's' && Math.abs(h.c - e.p.x) < 0.1 && Math.abs(h.y - e.p.y) < 0.1)) { const w = aConector(c, e), f = aDir({ q: w.q, espejo: false }, Z); mundo.agregar({ c: mas(mas(w.p, f, 0.5), Y, PUERTA.h / 2), ejes: [X, Y, Z], h: w.q % 2 ? v3(0.5, PUERTA.h / 2, PUERTA.w / 2) : v3(PUERTA.w / 2, PUERTA.h / 2, 0.5), mat: 'muro', tramo: c.i }); }
  if (L.infinito && c.i) for (const e of d.entradas) { const w = aConector(c, e), so = mundo.agregar({ c: mas(mas(w.p, aDir({ q: w.q, espejo: false }, Z), 0.5), Y, PUERTA.h / 2), ejes: [X, Y, Z], h: w.q % 2 ? v3(0.3, PUERTA.h / 2, PUERTA.w / 2) : v3(PUERTA.w / 2, PUERTA.h / 2, 0.3), mat: 'puerta', tramo: c.i }); so.on = false; L.puertas.push({ tramo: c.i, solido: so, p: w.p, q: w.q, atras: true }); }
  if (d.cierre) for (const s of d.salidas) { const w = aConector(c, s), f = aDir({ q: w.q, espejo: false }, Z), so = mundo.agregar({ c: mas(mas(w.p, f, -0.5), Y, PUERTA.h / 2), ejes: [X, Y, Z], h: w.q % 2 ? v3(0.3, PUERTA.h / 2, PUERTA.w / 2) : v3(PUERTA.w / 2, PUERTA.h / 2, 0.3), mat: 'puerta', tramo: c.i }); so.on = false; L.puertas.push({ tramo: c.i, solido: so, p: w.p, q: w.q }); }
  L.puestos[c.i] = d.puestos.map((p) => ({ k: p.k, p: M(p.p), ...(p.piso === undefined ? {} : { piso: p.piso }) })); if (d.pisos) { L.pisos[c.i] = L.puestos[c.i]; L.puestos[c.i] = L.pisos[c.i].filter((p) => !p.piso); } L.rutas[c.i] = d.rutas.map((r) => r.map((h) => ({ p: M(h.p), a: h.a })));
  if (c.id === 'nudo') { const lejos = (p: V3): number => Math.min(...L.rutas[c.i].flat().map((h) => largo(resta(h.p, p)))), l = L.puestos[c.i].filter((p) => p.k === 'suelo').sort((a, b) => lejos(b.p) - lejos(a.p)); if (l[0]) L.altares.push({ tramo: c.i, p: l[0].p, usado: false }); }
  if (c.id === 'horqueta') { const s = (c.i + REGIONES.indexOf(c.region)) % 2 ? 1 : -1, f = D(v3(-s)); L.sellos.push({ tramo: c.i, p: M(v3(s * 32.6, 0, 7.5)), yaw: Math.atan2(f.x, f.z), k: (['cadena', 'riel', 'aire'] as const)[(REGIONES.indexOf(c.region) + semilla) % 3], usado: false, vuelta: false }); } // la puerta sellada, contra el muro del costado
  for (const p of d.discos) L.discos.push({ t: p.t === 'carta' && c.i % 3 ? /* una de cada tres */ (c.i % 3 === 1 ? 'tiempo' : 'vida') : p.t, p: M(p.p), tramo: c.i, id: L.ids++, tomado: false });
  for (const p of d.anclas) L.anclas.push({ p: M(p), tramo: c.i });
  for (const r of d.rieles) { const v = tender(L.ids++, c.i, { ...r, ps: r.ps.map(M) }); L.rieles.push(v); if (v.largo > 18 && !r.fuera && !d.pisos) L.puestos[c.i].push({ k: 'riel', p: enRiel(v, v.largo * 0.7).p }); }
  for (const b of d.barras) { const u = D(v3(Math.sin(b.yaw), 0, Math.cos(b.yaw))); L.barras.push(colgarBarra(L.ids++, c.i, { ...b, p: M(b.p), yaw: Math.atan2(u.x, u.z) })); }
  if (d.cierre && !/^(arena|gira)/.test(c.id) && !(d.paisaje && d.exterior)) andamiar(L, c);
  for (const a of d.adornos) L.adornos.push({ tramo: c.i, a: { ...a, p: M(a.p), e: a.t === 'cadena' ? a.e : hh(a.e), yaw: (a.yaw ?? 0) + (c.q * Math.PI) / 2 } });
  encarnar(L, c, M); amueblar(L, c, semilla);
}
/** Volumen (de tramos) que contiene un punto; -1 si está afuera de todos. Prueba primero el preferido. */
export function tramoEn(k: Castillo, p: V3, prefiere = -1): number {
  const en = (c: Colocado): boolean => c.vols.some((b) => p.x >= b.min.x && p.x <= b.max.x && p.y >= b.min.y - 0.2 && p.y <= b.max.y && p.z >= b.min.z && p.z <= b.max.z);
  if (k.tramos[prefiere] && en(k.tramos[prefiere])) return prefiere;
  return k.tramos.find((c) => c && en(c))?.i ?? -1;
}
