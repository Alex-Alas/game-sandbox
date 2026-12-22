// El castillo-árbol: elige tramos con semilla, los une por sus conectores sin que se pisen y levanta el mundo.
import { Azar } from './azar.ts';
import { Mundo, type Solido } from './colision.ts';
import { PUERTA, type Adorno, type Caja3, type Conector, type Disco, type Hito, type PeligroDato, type Puesto, type Region, type Tipo, type TramoDato } from './obra.ts';
import { RAMA, RAMAS, TRAMOS, formas, tramo, type Ficha } from './tramos.ts';
import { largo, mas, resta, suma, v3, type V3 } from './vec.ts';

export interface Colocado { i: number; id: string; dato: TramoDato; region: Region; paso: number; rama: number; o: V3; q: number; espejo: boolean; vols: Caja3[] }
export interface Castillo {
  semilla: number; tramos: Colocado[];
  /** El recorrido: cada paso tiene un tramo, o dos cuando hay que elegir rama. */
  pasos: number[][];
  subida: number; // parte del recorrido que es subida, 0..1
}
export const REGIONES: Region[] = ['fragua', 'viento', 'filo'];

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

type Hueco = { clase: 'suelto'; op: string[] } | { clase: 'fijo'; id: string } | { clase: 'rama'; a: string; b: string };
/** Qué tramos lleva cada región, cumpliendo las reglas de variedad. */
function planear(az: Azar): { region: Region; hueco: Hueco }[] {
  const plan: { region: Region; hueco: Hueco }[] = [], usados = new Set<string>();
  let previo: Tipo = 'pasillo';
  const tipo = (f: Ficha): Tipo => tramo(f.id).tipo;
  for (const [ri, region] of REGIONES.entries()) {
    const pon = (hueco: Hueco): void => { plan.push({ region, hueco }); };
    if (ri === 0) pon({ clase: 'fijo', id: 'raiz' });
    const pool = TRAMOS.filter((f) => f.regiones.includes(region)); let elegidos: Ficha[] = [], cola: Ficha | undefined;
    for (let intento = 0; ; intento++) {
      if (intento > 4000) throw new Error(`La región ${region} no tiene combinación válida`);
      const l = az.baraja(pool).sort((a, b) => Number(usados.has(a.id)) - Number(usados.has(b.id)) + (az.sig() - 0.5) * 0.4), s = l.slice(0, 4); cola = l[4];
      const ts = s.map(tipo), todos = [previo, ...ts];
      if (todos.some((t, i) => i > 0 && t === todos[i - 1])) continue;
      if (todos.some((t, i) => t === 'ducto' && i + 1 < todos.length && todos[i + 1] !== 'sala')) continue; // del ducto se sale a una sala que se abre de golpe
      if (ts[3] === 'sala' || !ts.includes('sala') || !s.some((f) => tramo(f.id).exterior)) continue;
      if (!cola || tipo(cola) === 'sala' || new Set([...ts, tipo(cola), 'sala']).size < 5) continue;
      elegidos = s; break;
    }
    for (const f of elegidos) { pon({ clase: 'suelto', op: [f.id] }); usados.add(f.id); }
    const [a, b] = az.baraja(RAMAS); pon({ clase: 'rama', a: a.id, b: b.id });
    pon({ clase: 'suelto', op: [cola!.id] }); usados.add(cola!.id);
    pon({ clase: 'fijo', id: { fragua: 'arenaFragua', viento: 'arenaViento', filo: 'arenaFilo' }[region] }); previo = 'sala';
    if (region === 'filo') { pon({ clase: 'suelto', op: az.baraja(['vaina', 'hojas', 'caida']).filter((id) => tramo(id).tipo !== 'puente') }); pon({ clase: 'fijo', id: 'cima' }); }
  }
  return plan;
}

export function generar(semilla: number): Castillo {
  for (let vuelta = 0; vuelta < 60; vuelta++) {
    const az = new Azar(semilla * 977 + vuelta * 7919 + 13), plan = planear(az), tramos: Colocado[] = [], pasos: number[][] = [];
    let gasto = 0;
    const cabe = (vs: Caja3[]): boolean => vs.every((v) => tramos.every((t) => t.vols.every((w) => !seTocan(v, w))));
    const armar = (id: string, k: Conector, espejo: boolean, region: Region, rama = -1): Colocado => { const c: Colocado = { i: 0, id: id.split('/')[0], dato: tramo(id), region, paso: 0, rama, o: v3(), q: k.q, espejo, vols: [] }; c.o = resta(k.p, aDir(c, c.dato.entradas[0].p)); c.vols = c.dato.volumenes.map((b) => aCaja(c, b)); return c; };
    const poner = (cs: Colocado[]): void => { for (const c of cs) { c.i = tramos.length; c.paso = pasos.length; tramos.push(c); } pasos.push(cs.map((c) => c.i)); };
    const quitar = (n: number): void => { while (pasos.length > n) { tramos.length -= pasos.pop()!.length; } };
    // la Fragua crece pegada al pilar, el Viento gira alrededor a lo lejos y el Filo vuelve sobre el centro
    const nota = (region: Region, k: Conector): number => { const f = giro(v3(0, 0, 60), k.q), r = Math.hypot(k.p.x + f.x, k.p.z + f.z); return (region === 'fragua' ? r * 0.03 : region === 'viento' ? Math.abs(r - 150) * 0.03 : r * 0.03) + az.sig() * 1.6; };
    const seguir = (n: number, k: Conector): boolean => {
      if (n === plan.length) return true;
      if (++gasto > 2500) return false;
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
      for (const id of (hueco.clase === 'fijo' ? [hueco.id] : hueco.op).flatMap(formas)) for (const espejo of [false, true]) { const c = armar(id, k, espejo, region); if (!cabe(c.vols)) continue; const s = aConector(c, c.dato.salidas[0]); ops.push({ c, s, f: nota(region, s) }); }
      ops.sort((a, b) => a.f - b.f);
      for (const { c, s } of ops) { poner([c]); if (seguir(n + 1, s)) return true; quitar(base); }
      return false;
    };
    if (!seguir(0, { p: v3(), q: az.entero(4) })) continue;
    let total = 0, sube = 0; for (const t of tramos) for (const r of t.dato.rutas) { const m = medir(r); total += m.total; sube += m.sube; }
    if (sube / total > 0.66) continue;
    return { semilla, tramos, pasos, subida: sube / total };
  }
  throw new Error(`La semilla ${semilla} no dio un castillo válido`);
}
/** Un castillo de un solo tramo, para probarlo aislado. */
export function suelto(id: string): Castillo {
  const dato = tramo(id), c: Colocado = { i: 0, id, dato, region: [...TRAMOS, ...RAMAS].find((f) => f.id === id)?.regiones[0] ?? 'fragua', paso: 0, rama: -1, o: v3(), q: 0, espejo: false, vols: dato.volumenes };
  return { semilla: 0, tramos: [c], pasos: [[0]], subida: 0 };
}

export type Peligro = { tramo: number; solido?: Solido } & (
  | { t: 'fundido' | 'vacio'; caja: Caja3 }
  | { t: 'viento'; caja: Caja3; dir: V3; vel: number }
  | { t: 'prensa'; c: V3; h: V3; recorrido: number; periodo: number; fase: number; y: number; baja: boolean; avisa: number }
  | { t: 'cuchilla'; c: V3; u: V3; w: V3; largo: number; vel: number; fase: number; vaiven: number; punta: V3 }
  | { t: 'fragil'; c: V3; h: V3; pisada: number; rota: number });
export interface Puerta { tramo: number; solido: Solido; p: V3; q: number }
export interface DiscoVivo extends Disco { tramo: number; id: number; tomado: boolean }
/** El castillo ya en coordenadas de mundo: sólidos, peligros y todo lo que la partida consulta por tramo. */
export interface Levantado { mundo: Mundo; peligros: Peligro[]; porTramo: Peligro[][]; puertas: Puerta[]; discos: DiscoVivo[]; puestos: Puesto[][]; rutas: Hito[][][]; anclas: { p: V3; tramo: number }[]; adornos: { a: Adorno; tramo: number }[] }

export function levantar(k: Castillo): Levantado {
  const mundo = new Mundo(), L: Levantado = { mundo, peligros: [], porTramo: k.tramos.map(() => []), puertas: [], discos: [], puestos: [], rutas: [], anclas: [], adornos: [] };
  const X = v3(1), Y = v3(0, 1), Z = v3(0, 0, 1);
  for (const c of k.tramos) {
    const d = c.dato, impar = c.q % 2 === 1, hh = (h: V3): V3 => (impar ? v3(h.z, h.y, h.x) : { ...h }), M = (p: V3): V3 => aMundo(c, p), D = (p: V3): V3 => aDir(c, p);
    for (const s of d.solidos) mundo.agregar({ c: M(s.c), ejes: [D(s.ejes[0]), D(s.ejes[1]), D(s.ejes[2])], h: s.h, mat: s.mat, tramo: c.i, casco: s.casco?.map(M) });
    for (const p of d.peligros as PeligroDato[]) {
      let w: Peligro;
      if (p.t === 'cuchilla') w = { t: 'cuchilla', tramo: c.i, c: M(p.c), u: D(p.eje === 'x' ? Z : X), w: D(p.eje === 'y' ? Z : v3(0, -1)), largo: p.largo, vel: p.vel, fase: p.fase, vaiven: p.vaiven, punta: v3() };
      else if (p.t === 'viento') w = { t: 'viento', tramo: c.i, caja: aCaja(c, p.caja), dir: D(p.dir), vel: p.vel };
      else if (p.t === 'prensa') { const cc = M(p.c), h = hh(p.h); w = { t: 'prensa', tramo: c.i, c: cc, h, recorrido: p.recorrido, periodo: p.periodo, fase: p.fase, y: p.recorrido, baja: false, avisa: 0, solido: mundo.agregar({ c: cc, ejes: [X, Y, Z], h, mat: 'prensa', tramo: c.i, recorrido: v3(0, p.recorrido) }) }; }
      else if (p.t === 'fragil') { const cc = M(p.c), h = hh(p.h); w = { t: 'fragil', tramo: c.i, c: cc, h, pisada: 0, rota: 0, solido: mundo.agregar({ c: cc, ejes: [X, Y, Z], h, mat: 'fragil', tramo: c.i }) }; }
      else w = { t: p.t, tramo: c.i, caja: aCaja(c, p.caja) };
      L.peligros.push(w); L.porTramo[c.i].push(w);
    }
    if (d.cierre) for (const s of d.salidas) { const w = aConector(c, s), f = aDir({ q: w.q, espejo: false }, Z), so = mundo.agregar({ c: mas(mas(w.p, f, -0.5), Y, PUERTA.h / 2), ejes: [X, Y, Z], h: w.q % 2 ? v3(0.3, PUERTA.h / 2, PUERTA.w / 2) : v3(PUERTA.w / 2, PUERTA.h / 2, 0.3), mat: 'puerta', tramo: c.i }); so.on = false; L.puertas.push({ tramo: c.i, solido: so, p: w.p, q: w.q }); }
    L.puestos.push(d.puestos.map((p) => ({ k: p.k, p: M(p.p) }))); L.rutas.push(d.rutas.map((r) => r.map((h) => ({ p: M(h.p), a: h.a }))));
    for (const p of d.discos) L.discos.push({ t: p.t, p: M(p.p), tramo: c.i, id: L.discos.length, tomado: false });
    for (const p of d.anclas) L.anclas.push({ p: M(p), tramo: c.i });
    for (const a of d.adornos) L.adornos.push({ tramo: c.i, a: { ...a, p: M(a.p), e: a.t === 'cadena' ? a.e : hh(a.e), yaw: (a.yaw ?? 0) + (c.q * Math.PI) / 2 } });
  }
  return L;
}
/** Volumen (de tramos) que contiene un punto; -1 si está afuera de todos. Prueba primero el preferido. */
export function tramoEn(k: Castillo, p: V3, prefiere = -1): number {
  const en = (c: Colocado): boolean => c.vols.some((b) => p.x >= b.min.x && p.x <= b.max.x && p.y >= b.min.y - 0.2 && p.y <= b.max.y && p.z >= b.min.z && p.z <= b.max.z);
  if (prefiere >= 0 && en(k.tramos[prefiere])) return prefiere;
  for (const c of k.tramos) if (en(c)) return c.i;
  return -1;
}
