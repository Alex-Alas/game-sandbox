// El castillo visible: una malla por tramo, la fachada que lo vuelve castillo-árbol desde afuera, y todo lo que se mueve
// (prensas, cuchillas, losas, barras de encierro, corrientes, discos y anclas).
import { escudo } from './oficio.ts';
import { Group, type InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry, type ShaderMaterial, TorusGeometry, Vector3, type BufferGeometry, type Material, Vector2, Vector4 } from 'three';
import { aMundo, aConector, seTocan, type Altar, type DiscoVivo, type Peligro, type Puerta } from '../sim/castillo.ts';
import type { Caja3 } from '../sim/obra.ts';
import type { Partida } from '../sim/partida.ts';
import { sosten, type Barra } from '../sim/barras.ts';
import { tallarBarra } from './barras3d.ts';
import { enRiel, type Riel } from '../sim/rieles.ts';
import { cruz, dist, mas, mezcla, por, resta, v3, type V3 } from '../sim/vec.ts';
import { Azar } from '../sim/azar.ts';
import type { Sello } from '../sim/sellos.ts';
import { decorar, decorarPor } from './decorado.ts';
import { ritos } from './vigilia.ts';
import { DE_REGION, U, matAgua, matBruma, matCastillo, matFundido, matHaz, matJoya, matLuz, matRiel, matVapor, matViento } from './materiales.ts';
import { detallar } from './detalle.ts';
import { Follaje, hojear } from './follaje.ts';
import { ROPA, tallarRebote, vestirReino } from './paisaje.ts';
import { AIRE, P } from './paleta.ts';
import { ESTAMPA } from './estampa.ts';
import { matPortal } from './portal.ts';
import { cincho, en, eslabones, mt, remaches } from './forja.ts';
import { Talla } from './talla.ts';

/** Cuántos pasos atrás se olvida lo de adentro de una sala: la de recién y la anterior quedan, por si alguien vuelve. */ const ATRAS = 3;
const ID_MAT: Record<string, number> = { muro: 0, piso: 1, pieza: 2, viga: 3, correr: 4 };
interface Movil { p: Peligro; o: Object3D; marca?: Mesh; tramo: number; cae: number }
export interface Foco { p: V3; h: number; k: number; tramo: number }

/** El premio de afuera: una carta con el escudo de los dos lados. */
let laCarta: BufferGeometry | null = null; const naipe = (): BufferGeometry => { if (!laCarta) { const t = new Talla(); t.placa([[-0.42, -0.62], [0.42, -0.62], [0.42, 0.62], [-0.42, 0.62]], 0.1, 0.05); for (const y of [0, Math.PI]) en(t, mt(0, 0, 0, 0, y), () => escudo(t, 0.17, 0, 0, 0.05)); laCarta = t.geometria(); } return laCarta; };
export class Castillo3D {
  /** Con la pantalla tapada se talla sin cuidar los cuadros; jugando, un poco cada cuatro. */
  prisa = false; private turno = 0;
  /** Todas las salas están talladas: buen momento para preparar sus materiales. */
  /** Una sala cercana quedó armada: conviene compilarla y subirla antes de que se la vea. */ alTallar: (o: Group) => void = () => {}; private tibias = new Set<number>();
  raiz = new Group(); focos: Foco[] = []; private barras: { b: Barra; o: Group; tramo: number }[] = []; private moviles: Movil[] = []; private discos: { o: Object3D; d: DiscoVivo; tramo: number }[] = []; private anclas: { o: Object3D; p: V3; tramo: number }[] = []; private puertas: { o: Object3D; on: boolean; t: number; w: Puerta; tramo: number }[] = []; private altares: { o: Mesh; a: Altar; tramo: number }[] = []; private sellos: { o: Mesh; s: Sello; tramo: number }[] = []; private rieles: { r: Riel; m: ShaderMaterial; tramo: number }[] = []; private cola: number[] = []; private aro: Mesh | null = null;
  private mat = matCastillo(); private fundido = matFundido(); /** La tinta que sube en la cima. */ private marea: Mesh | null = null;
  private crece(g: Partida): void { const C = g.crecida; if (!C) { if (this.marea) this.marea.visible = false; return; } if (!this.marea) { this.marea = new Mesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), this.fundido); this.raiz.add(this.marea); } const v = g.castillo.tramos[C.tramo].vols[0], m = this.marea; m.visible = true; m.scale.set(v.max.x - v.min.x + 60, 1, v.max.z - v.min.z + 60); m.position.set((v.min.x + v.max.x) / 2, C.y, (v.min.z + v.max.z) / 2); }
  private aguas: { p: Extract<Peligro, { t: 'agua' }>; o: Mesh; tramo: number }[] = []; private luces = new Map<string, Material>(); private porTramo = new Map<number, Group>(); private cerca = -1; private formas = sueltas(); private oro = matJoya(P.tiempo); private verde = matJoya(P.vida); private marcas = matLuz(P.cobre, 0.95); private yy = new Map<number, [number, number]>(); private mt = new Matrix4();
  private altar: Object3D | null = null; altarP: V3 | null = null; private g: Partida;

  /** `deAPoco`: no se levanta acá sino en `actualizar`, un rato por cuadro; está para verse cuando queda `asentado`. */
  constructor(g: Partida, deAPoco = false) {
    this.g = g; this.obra = this.levanta(); if (!deAPoco) { while (!this.obra.next().done); this.obra = null; this.acaba(2); this.asentado = true; }
    if (g.infinito && g.record > 5) { const m = new Mesh(new TorusGeometry(46, 0.22, 6, 96).rotateX(Math.PI / 2), this.luz(P.tiempo, 1.8)); m.position.y = g.record; m.frustumCulled = false; this.raiz.add(m); this.aro = m; }
  }
  private obra: Generator<void, void> | null; /** Está la piedra de todas las salas y lo de adentro de las que se ven. */ asentado = false;
  private *levanta(): Generator<void, void> { for (const c of this.g.castillo.tramos) { this.sumar(c.i); yield; } this.tronco(); }
  private asienta(ms: number): void { const t = performance.now(); while (this.obra && performance.now() - t < ms) if (this.obra.next().done) this.obra = null; if (this.obra) return; while (performance.now() - t < ms) { if (![...this.faltan.keys()].some((i) => this.lejos(i) < 2)) { this.asentado = true; return; } this.labra(4, 1); } }
  /** Avanza un rato sin mostrarse; dice si ya está. */ adelanta(ms: number): boolean { if (!this.asentado) this.asienta(ms); return this.asentado; }
  private grupo(i: number): Group { return this.porTramo.get(i)!; }
  /** Encola tramos recién brotados: se tallan de a uno por cuadro. */
  brota(is: number[]): void { this.cola.push(...is); }
  /** Suelta la malla y todo lo que se movía en los tramos que la simulación olvidó. */
  poda(is: number[]): void {
    const v = new Set(is), queda = (x: { tramo: number }): boolean => !v.has(x.tramo); this.cola = this.cola.filter((i) => !v.has(i)); for (const i of is) { this.faltan.delete(i); this.tibias.delete(i); } for (const i of is) { const gr = this.porTramo.get(i); if (gr) { const fuera = gr.userData.fuera as Group; this.raiz.remove(fuera); vaciar(fuera, this.formas); if (!gr.parent) vaciar(gr, this.formas); this.porTramo.delete(i); this.yy.delete(i); } }
    this.focos = this.focos.filter(queda); this.moviles = this.moviles.filter(queda); this.discos = this.discos.filter(queda); this.anclas = this.anclas.filter(queda); this.puertas = this.puertas.filter(queda); this.altares = this.altares.filter(queda); this.sellos = this.sellos.filter(queda); this.rieles = this.rieles.filter(queda); this.barras = this.barras.filter(queda); this.aguas = this.aguas.filter(queda); this.portales = this.portales.filter(queda);
  }
  /** Todo lo que se mueve o alumbra, por si hay que soltar lo de una sala. */
  private listas(): { tramo: number }[][] { return [this.focos, this.moviles, this.discos, this.anclas, this.puertas, this.altares, this.sellos, this.rieles, this.barras, this.aguas, this.portales]; }
  /** Salas que quedaron `ATRAS` pasos o más y todavía tienen lo suyo tallado. */ private sobran: number[] = [];
  private atras(i: number): boolean { const g = this.g; return g.castillo.tramos[g.tramo].paso - (g.castillo.tramos[i]?.paso ?? 0) >= ATRAS; }
  /** Suelta lo de adentro de una sala que ya pasó, en la memoria y en la placa; la piedra queda, que se ve de lejos. Si se vuelve, se talla igual que la primera vez: sale de la semilla. */
  private olvida(i: number): void {
    const gr = this.porTramo.get(i); if (!gr || this.faltan.has(i) || !this.atras(i)) return; const fijo = gr.userData.fijo as Set<unknown>, va = new Group(); for (const o of [...gr.children]) if (!fijo.has(o)) va.add(o); vaciar(va, this.formas);
    for (const l of this.listas()) { let n = 0; for (const x of l) if (x.tramo !== i || fijo.has(x)) l[n++] = x; l.length = n; } this.tibias.delete(i); this.faltan.set(i, this.adentro(i));
  }
  /** Talla un tramo entero. */
  private sumar(i: number): void {
    const g = this.g, c = g.castillo.tramos[i], fuera = new Group(), gr = new Group(); fuera.add(gr); this.porTramo.set(i, gr); this.raiz.add(fuera); this.cerca = -1; const t = new Talla(), A = AIRE[c.region], ys = [...c.dato.entradas, ...c.dato.salidas].map((e) => aConector(c, e).p.y), lo = Math.min(...ys), hi = Math.max(...ys), max = Math.max(...c.vols.map((v) => v.max.y));
    const y0 = lo + (c.dato.exterior ? -7 : 3.4), y1 = c.dato.exterior ? hi + 14 : Math.max(max - 2, y0 + 5);
    this.yy.set(i, [y0, y1]); for (const s of g.mundo.solidos) {
      const id = ID_MAT[s.mat]; if (s.tramo !== c.i || id === undefined) continue; t.extra = [y0, y1, id + DE_REGION[c.region]];
      t.tinte(s.mat === 'muro' ? A.piedra : s.mat === 'piso' ? A.piso : s.mat === 'pieza' ? 0x4c4866 : s.mat === 'viga' ? 0x24243a : 0xffffff);
      if (s.casco) t.casco(s.casco); else t.caja(s.c, s.ejes, s.h);
    }
    this.fachada(c.i, t, [y0, y1]); t.bisel = 0.07; this.umbrales(c.i, t); this.marcos(c.i, t); t.bisel = 0; if (c.dato.exterior && !c.dato.paisaje) this.adorna(i, t);
    const m = new Mesh(t.geometria(), this.mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; const fo = fondo(m); gr.userData.piedra = m; gr.userData.fondo = fo; gr.userData.fuera = fuera; fuera.add(m, fo); gr.userData.fijo = new Set<unknown>([...gr.children, ...this.listas().flat().filter((x) => x.tramo === i)]); this.faltan.set(i, this.adentro(i));
  }
  private adorna(i: number, t: Talla): void { const g = this.g, c = g.castillo.tramos[i]; for (const p of decorar(g, c, t, this.yy.get(i)!, this.grupo(i), this.mat)) this.focos.push({ p, h: P.solCima, k: 75, tramo: i }); }
  /** Lo que solo se ve desde la sala o la de al lado. Va por pasos: las salas lejanas se tallan de a poco mientras se juega. */
  private *adentro(i: number): Generator<void, void> {
    const c = this.g.castillo.tramos[i], gr = this.grupo(i), pone = (t: Talla): void => { if (t.vacia) return; const f = new Mesh(t.suelta(), this.mat); f.receiveShadow = true; f.matrixAutoUpdate = false; gr.add(f); };
    yield* hojear(this.g.mundoDe(i)); const t = new Talla(), junta = (): void => { if (t.pos.length > 18000) pone(t); }; for (const _ of this.cadenas(i, t)) { junta(); yield; }
    if (c.dato.paisaje) { const f = vestirReino(this.g, c, gr, this.mat, (h, k) => this.luz(h, k)); let r = f.next(); while (!r.done) { yield; r = f.next(); } for (const q of r.value) this.focos.push({ ...q, tramo: i }); } else if (!c.dato.exterior) { const f = decorarPor(this.g, c, t, this.yy.get(i)!, gr, this.mat); let r = f.next(); while (!r.done) { junta(); yield; r = f.next(); } for (const p of r.value) this.focos.push({ p, h: P.solCima, k: 75, tramo: i }); } if (!c.dato.paisaje) { const m = this.g.mundoDe(i), R = ROPA[m], h = new Follaje(m, R.hojas, new Azar(this.g.semilla * 61 + i)); for (const _ of detallar(this.g, c, gr, this.mat, R, h)) { junta(); yield; } yield* h.suelta(gr); } pone(t); yield; yield* ritos(this.g, i, gr); yield; yield* this.peligros(i); yield* this.sueltos(i);
  }
  private faltan = new Map<number, Generator<void, void>>();
  private lejos(i: number): number { const g = this.g; return Math.abs((g.castillo.tramos[i]?.paso ?? 1e9) - g.castillo.tramos[g.tramo].paso); }
  /** Termina ya las salas a menos de `d` pasos. */
  acaba(d = Infinity): void { for (const [i, f] of this.faltan) if (this.lejos(i) < d) { this.faltan.delete(i); while (!f.next().done); } }
  /** Avanza la sala pendiente más cercana durante unos milisegundos. `tope`: hasta cuántos pasos de distancia. */
  labra(ms = 3, tope = Infinity): void {
    if (!this.faltan.size) return; const t = performance.now(); let k = -1, m = Infinity; for (const i of this.faltan.keys()) { const d = this.lejos(i); if (d < m && !this.atras(i)) { m = d; k = i; } }
    if (k < 0 || m > tope) return; const f = this.faltan.get(k)!; do { if (f.next().done) { this.faltan.delete(k); this.entibia(); break; } } while (performance.now() - t < ms);
  }
  /** Un rato de tallado con el juego parado. */ adelantar(ms: number): void { if (this.asentado) this.labra(ms, 5); }
  /** Avisa de las salas vecinas ya armadas que todavía no pasaron por la placa. */
  private entibia(): void { for (const [i, gr] of this.porTramo) if (!this.tibias.has(i) && !this.faltan.has(i) && this.lejos(i) < 3) { this.tibias.add(i); this.alTallar(gr.userData.fuera as Group); if (!gr.parent) this.alTallar(gr); } }
  private luz(h: number, k = 1.4): Material { const c = `${h}-${k}`; let m = this.luces.get(c); if (!m) { m = matLuz(h, k); this.luces.set(c, m); } return m; }
  private libre(b: Caja3, propio = -1): boolean { return this.g.castillo.tramos.every((c) => c.i === propio || c.vols.every((v) => !seTocan(b, v, -0.2))); }

  /** Contrafuertes, almenas, agujas y raíces colgantes: solo donde no tapan ningún recorrido. */
  private fachada(i: number, t: Talla, yy: [number, number]): void {
    const c = this.g.castillo.tramos[i], az = new Azar(this.g.semilla * 131 + i), A = AIRE[c.region]; if (c.dato.exterior) return; if (c.dato.redondo) { this.torre(c.i, t, yy); return; } if (c.dato.planta) { this.silueta(c.i, t, yy); return; }
    const v = c.vols[0], cx = (v.min.x + v.max.x) / 2, cz = (v.min.z + v.max.z) / 2, w = v.max.x - v.min.x, l = v.max.z - v.min.z, alto = v.max.y - v.min.y; const R = DE_REGION[c.region]; t.extra = [yy[0], yy[1], 2 + R]; t.tinte(A.piedra, 0.62);
    const pon = (x: number, y: number, z: number, bx: number, bz: number, tx: number, tz: number, h: number, dx = 0, dz = 0, pre: () => void = () => {}): boolean => {
      const mx = Math.max(bx, tx + Math.abs(dx) * 2) / 2, mz = Math.max(bz, tz + Math.abs(dz) * 2) / 2, b = { min: v3(x - mx, y, z - mz), max: v3(x + mx, y + h, z + mz) }; if (!this.libre(b, i)) return false;
      if (seTocan(b, v, 0.02) || c.vols.slice(1).some((q) => seTocan(b, q))) return false; pre(); t.prisma(x, y, z, bx, bz, tx, tz, h, dx, dz); return true;
    };
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = cx + sx * (w / 2 + 1.3), z = cz + sz * (l / 2 - 2.6); pon(x, v.min.y - 9, z, 0.6, 1, 2.5, 5, 9) && pon(x, v.min.y, z, 2.5, 5, 1.7, 3.6, alto + 3) && pon(x, v.max.y + 3, z, 1.7, 3.6, 0.15, 0.15, 7); }
    if (alto > 10) for (const s of [-1, 1]) for (let z = v.min.z + 11; z < v.max.z - 9; z += 11) pon(cx + s * (w / 2 + 0.7), v.min.y + 1, z, 1.4, 2.4, 1.2, 1.6, alto - 3);
    t.extra = [yy[0], yy[1], R]; t.tinte(A.piedra, 0.85);
    if (this.libre({ min: v3(v.min.x, v.max.y, v.min.z), max: v3(v.max.x, v.max.y + 2.4, v.max.z) }, i)) { // almenas en filo
      for (let x = v.min.x + 1.5; x < v.max.x - 1; x += 4.6) for (const z of [v.min.z + 0.5, v.max.z - 0.5]) t.prisma(x, v.max.y, z, 2.4, 1, 1.5, 0.35, 2.2);
      for (let z = v.min.z + 4; z < v.max.z - 3; z += 4.6) for (const x of [v.min.x + 0.5, v.max.x - 0.5]) t.prisma(x, v.max.y, z, 1, 2.4, 0.35, 1.5, 2.2);
    }
    const g = Math.min(w, l) * 0.16; for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) if (az.sig() < 0.6 && w > 14) { const h = az.entre(12, 30) * (this.g.infinito ? 0.35 : 1), x = cx + sx * (w / 2 - g * 0.7), z = cz + sz * (l / 2 - g * 0.7); t.tinte(A.piedra, 0.8); if (pon(x, v.max.y, z, g, g, g * 0.86, g * 0.86, h * 0.4)) { t.tinte(0x24243a); pon(x, v.max.y + h * 0.4, z, g * 1.15, g * 1.15, 0.1, 0.1, h); } }
    t.tinte(A.piedra, 0.5); t.extra = [yy[0], yy[1], 2 + R]; for (const h of [34, 20, 9]) if (pon(cx, v.min.y - h, cz, w * 0.12, l * 0.12, w * 0.92, l * 0.92, h)) break;
  }
  /** Por fuera, una planta dibujada: raíz que se afina, cinchos y almenas siguiendo el muro de verdad. */
  private silueta(i: number, t: Talla, yy: [number, number]): void {
    const c = this.g.castillo.tramos[i], v = c.vols[0], A = AIRE[c.region], D = DE_REGION[c.region], ps = c.dato.planta!.map((p) => aMundo(c, p)), n = ps.length, m = ps.reduce((s, p) => mas(s, p, 1 / n), v3()), area = ps.reduce((s, p, k) => s + p.x * ps[(k + 1) % n].z - ps[(k + 1) % n].x * p.z, 0), L = area > 0 ? ps.slice().reverse() : ps;
    const aro = (k: number, y: number): V3[] => L.map((p) => v3(m.x + (p.x - m.x) * k, y, m.z + (p.z - m.z) * k)), F = { suave: false, tapas: false } as const; t.extra = [yy[0], yy[1], 2 + D]; t.tinte(A.piedra, 0.5);
    for (const h of [38, 24, 12]) if (this.libre({ min: v3(v.min.x, v.min.y - h, v.min.z), max: v3(v.max.x, v.min.y - 0.3, v.max.z) }, i)) { t.anillos([aro(0.03, v.min.y - h), aro(0.35, v.min.y - h * 0.7), aro(0.72, v.min.y - h * 0.32), aro(0.99, v.min.y)], F); break; }
    if (c.dato.boca || !this.libre({ min: v3(v.min.x, v.max.y, v.min.z), max: v3(v.max.x, v.max.y + 2.4, v.max.z) }, i)) return; t.extra = [yy[0], yy[1], D]; t.tinte(A.piedra, 0.85);
    L.forEach((p, k) => { const q = L[(k + 1) % n], l = Math.hypot(q.x - p.x, q.z - p.z), u = v3((q.x - p.x) / l, 0, (q.z - p.z) / l), w = v3(-u.z, 0, u.x), s = (p.x - m.x) * w.x + (p.z - m.z) * w.z > 0 ? -0.5 : 0.5, cu = Math.max(1, Math.round(l / 4.4)); for (let j = 0; j < cu; j++) { const x = mas(mas(p, u, (l * (j + 0.5)) / cu), w, s); t.caja(v3(x.x, v.max.y + 1, x.z), [u, v3(0, 1), w], v3(1.1, 1, 0.5)); } });
  }
  /** Por fuera, una torre redonda: raíz en punta, cinchos de piedra, contrafuertes y corona de ménsulas bajo las almenas. */
  private torre(i: number, t: Talla, yy: [number, number]): void {
    const c = this.g.castillo.tramos[i], v = c.vols[0], x = (v.min.x + v.max.x) / 2, z = (v.min.z + v.max.z) / 2, R = (v.max.x - v.min.x) / 2, A = AIRE[c.region], D = DE_REGION[c.region], F = { suave: false, tapas: false } as const;
    t.extra = [yy[0], yy[1], 2 + D]; t.tinte(A.piedra, 0.5); for (const h of [44, 28, 14]) if (this.libre({ min: v3(x - R, v.min.y - h, z - R), max: v3(x + R, v.min.y - 0.3, z + R) }, i)) { t.torno([[0.4, -h], [R * 0.34, -h * 0.72], [R * 0.72, -h * 0.34], [R * 0.98, 0]], 16, F, x, v.min.y, z); break; }
    t.tinte(A.piedra, 0.72); for (const [y, s] of [[0.5, 0.7], [15, 0.45], [30, 0.45]] as const) t.torno([[R + 0.35, y - 0.7], [R + 0.35 + s, y - 0.3], [R + 0.35 + s, y + 0.3], [R + 0.35, y + 0.7]], 16, F, x, v.min.y, z);
    t.torno([[R + 0.3, v.max.y - v.min.y - 4], [R + 1.5, v.max.y - v.min.y - 1.2], [R + 1.5, v.max.y - v.min.y + 0.9], [R, v.max.y - v.min.y + 0.9]], 16, F, x, v.min.y, z);
  }
  /** El pilar y las ramas de piedra que unen cada sala con él. */
  private tronco(): void {
    const t = new Talla(), g = this.g, tr = g.castillo.tramos; t.extra = [-60, 160, 2]; t.tinte(0x3a354e); const y = Math.min(...tr.map((c) => Math.min(...c.vols.map((v) => v.min.y))));
    t.prisma(0, y - 230, 0, 150, 150, 44, 44, 190).prisma(0, y - 40, 0, 44, 44, 30, 30, 34);
    const choca = (a: V3, b: V3, r: number, propio: number): boolean => { const l = dist(a, b), n = Math.ceil(l / 5); for (let k = 0; k <= n; k++) { const p = mezcla(a, b, k / n); if (!this.libre({ min: v3(p.x - r, p.y - r, p.z - r), max: v3(p.x + r, p.y + r, p.z + r) }, propio)) return true; } return false; };
    /* cada rama va de su sala al corazón del pilar en dos tramos; si no hay un camino libre entero, no se dibuja: media rama en el aire se ve rota */
    const rama = (a: V3, i: number): boolean => {
      const r = Math.hypot(a.x, a.z) || 1;
      for (const hondo of [16, 34, 60, 100]) for (const q of [0.35, 0.6, 0.85, 0.2, 0.5, 0.72]) for (const k of [1.05, 0.5, 1.8]) {
        const b = v3(a.x * (1 - q), Math.max(y - 90, a.y - r * q * k - 14), a.z * (1 - q)), d = v3((a.x / r) * 6, Math.min(y - hondo, b.y - r * (1 - q) * 0.85), (a.z / r) * 6); /* siempre cuesta abajo: tendidas parecen patas */
        if (d.y < y - 215 || b.y > a.y - 6 || choca(a, b, 3.4, i) || choca(b, d, 4.6, -1)) continue;
        const l = dist(b, d), codo = mezcla(b, d, -3.4 / l); t.barra(b, a, 5.4, 6.4).barra(d, codo, 8, 9); return true;
      } return false;
    };
    if (!g.infinito) for (const c of tr) if (c.i % 2 === 0) { const v = c.vols[0]; rama(v3((v.min.x + v.max.x) / 2, v.min.y - 4, (v.min.z + v.max.z) / 2), c.i); }
    const m = new Mesh(t.geometria(), this.mat); m.matrixAutoUpdate = false; this.raiz.add(m, fondo(m));
  }
  private *cadenas(i: number, t: Talla): Generator<void, void> {
    t.extra = [0, 1, 3]; t.tinte(0x2a2b3c);
    for (const { a, tramo } of this.g.lev.adornos) if (tramo === i && a.t === 'cadena') { eslabones(t, a.p, v3(a.p.x, a.p.y + a.e.y, a.p.z), 0.34, 0.085, 9, 5); yield; }
  }
  /** Cada pared para correr va engastada: filete de paja arriba y abajo, y topes de hierro en las puntas. */
  private marcos(i: number, t: Talla): void {
    t.extra = [-9999, -9998, 8 + DE_REGION[this.g.castillo.tramos[i].region]]; for (const s of this.g.mundo.solidos) if (s.tramo === i && s.mat === 'correr') { const [a, b, c] = s.ejes, h = s.h, x = h.x < h.z, L = x ? h.z : h.x, u = x ? c : a, g = (x ? h.x : h.z) + 0.1, pon = (p: V3, l: number, y: number): void => { t.caja(p, [a, b, c], x ? v3(g, y, l) : v3(l, y, g)); };
      t.tinte(P.paja, 0.62); for (const q of [-1, 1]) pon(mas(s.c, b, q * (h.y + 0.1)), L + 0.3, 0.13); t.tinte(0x24263a); for (const q of [-1, 1]) pon(mas(s.c, u, q * (L + 0.12)), 0.2, h.y + 0.34); }
  }
  /** Marcos de hierro en cada puerta, con chevrones hacia la marcha o el icono de la rama. */
  private umbrales(i: number, t: Talla): void {
    const c = this.g.castillo.tramos[i], sig = this.g.castillo.pasos[c.paso + 1] ?? [];
    c.dato.salidas.forEach((s, n) => {
      const k = aConector(c, s), a = (k.q * Math.PI) / 2, f = v3(Math.sin(a), 0, Math.cos(a)), r = v3(Math.cos(a), 0, -Math.sin(a)), Y = v3(0, 1, 0), en = (x: number, y: number, z: number): V3 => mas(mas(mas(k.p, r, x), Y, y), f, z); if (c.id === 'cima') return; t.extra = [0, 1, 3]; t.tinte(0x1a1b28);
      for (const x of [-1, 1]) t.caja(en(x * 3.35, 2.9, -0.7), [r, Y, f], v3(0.4, 2.9, 0.8)); t.caja(en(0, 5.85, -0.7), [r, Y, f], v3(3.8, 0.4, 0.8));
      this.portal(c.i, n, en, a); const dest = sig[sig.length > 1 ? n : 0], premio = dest !== undefined && sig.length > 1 ? this.g.castillo.tramos[dest].dato.premio : undefined, gl = new Talla();
      if (premio) { const o = en(0, 7.6, -1.6), h = premio === 'tiempo' ? P.tiempo : premio === 'vida' ? P.vida : P.impulsoF; glifo(gl, premio, o, r, f); const m = new Mesh(gl.geometria(), this.luz(h, 1.5)); this.grupo(i).add(m); this.focos.push({ p: mas(o, f, -2), h, k: 60, tramo: i }); }
      else { for (const y of [0, 0.75, 1.5]) for (const x of [-1, 1]) gl.barra(en(x * 0.95, 6.75 + y, -1.55), en(0, 7.3 + y, -1.55), 0.16, 0.2); this.grupo(i).add(new Mesh(gl.geometria(), this.luz(P.salida, 1.7))); }
    });
  }
  /** La membrana de la puerta y su marco de luz, con los colores de lo que hay del otro lado. */
  private portales: { m: ShaderMaterial; o: Mesh; tramo: number }[] = [];
  /** Lo de adentro de una sala vecina de otro mundo solo se ve de cerca, a través de la membrana: de lejos el portal es opaco y no hace falta dibujarlo. */
  private asoma(i: number, ojo: V3): boolean {
    const g = this.g, t = g.castillo.tramos, a = t[i]; if (!a || g.mundoDe(i) === g.lienzo) return true; const abierta = (c: typeof a): boolean => c.dato.exterior || (!!c.dato.paisaje && c.dato.paisaje !== 'cueva'); if (abierta(a) && abierta(t[g.tramo])) return true; /* al aire libre se ve por encima de los muros */ const va = a.paso > t[g.tramo].paso;
    for (const q of this.portales) if (va ? q.tramo === g.tramo : q.tramo === i) { const p = q.o.position; if (Math.hypot(p.x - ojo.x, p.y - ojo.y, p.z - ojo.z) < 9) return true; } return false;
  }
  private portal(i: number, n: number, en: (x: number, y: number, z: number) => V3, a: number): void {
    const de = this.g.mundoDe(i), hacia = this.g.mundoTras(i, n); if (hacia === de) return; const gr = this.grupo(i), w = 6.1, h = 5.55, mat = matPortal(hacia, de, w, h), m = new Mesh(new PlaneGeometry(w, h), mat), p = en(0, h / 2 - 0.05, -0.02); m.position.set(p.x, p.y, p.z); m.rotation.y = a + Math.PI; m.renderOrder = 3; gr.parent!.add(m); this.portales.push({ m: mat, o: m, tramo: i }); // cuelga de la piedra: se ve aunque lo de adentro esté guardado
    const luz = new Talla(), h1 = ESTAMPA[hacia].portal[1]; for (const x of [-1, 1]) luz.barra(en(x * 2.98, 0, -0.62), en(x * 2.98, 5.42, -0.62), 0.09, 0.09); luz.barra(en(-2.98, 5.42, -0.62), en(2.98, 5.42, -0.62), 0.09, 0.09); gr.add(new Mesh(luz.geometria(), this.luz(h1, 1.6))); this.focos.push({ p: en(0, 3, -2.4), h: h1, k: 110, tramo: i });
  }
  private *peligros(i: number): Generator<void, void> {
    const gr = this.grupo(i); for (const p of this.g.lev.porTramo[i]) {
      yield; if (p.t === 'vacio') { const b = p.caja; for (const [dy, a, f] of [[0.35, 1, 0], [1.15, 0.8, 3.7]]) { const m = new Mesh(new PlaneGeometry(b.max.x - b.min.x, b.max.z - b.min.z).rotateX(-Math.PI / 2), matBruma()), u = (m.material as any).uniforms; u.uAlfa.value = a; u.uFase.value = f; m.position.set((b.min.x + b.max.x) / 2, b.max.y + dy, (b.min.z + b.max.z) / 2); m.renderOrder = f ? 2 : 1; gr.add(m); } }
      if (p.t === 'fundido') { const b = p.caja, g = new PlaneGeometry(b.max.x - b.min.x, b.max.z - b.min.z); g.rotateX(-Math.PI / 2); const m = new Mesh(g, this.fundido); m.position.set((b.min.x + b.max.x) / 2, b.max.y - 0.02, (b.min.z + b.max.z) / 2); gr.add(m); this.focos.push({ p: v3(m.position.x, b.max.y + 3.5, m.position.z), h: P.peligro, k: Math.min(900, 120 + (b.max.x - b.min.x) * (b.max.z - b.min.z) * 1.4), tramo: i }); }
      else if (p.t === 'agua') this.agua(p, gr);
      else if (p.t === 'tambor' && p.forma) { // el hongo que rebota y la lona del toldo: lo de arriba se hunde desde su pie y vuelve
        const { quieto, pinta, brilla } = tallarRebote(this.g.mundoDe(i), p.forma, p.tam!, [9999, 9998, 3 + DE_REGION[this.g.castillo.tramos[i].region]]), o = new Group(), arriba = new Mesh(pinta.geometria(), this.mat), base = p.forma === 'hongo' ? p.tam!.y * 1.02 : p.tam!.y + 0.32; arriba.castShadow = arriba.receiveShadow = true; arriba.add(new Mesh(brilla.geometria(), this.luz(P.tiempo, 1.1))); o.add(arriba);
        if (!quieto.vacia) { const m = new Mesh(quieto.geometria(), this.mat); m.castShadow = true; o.add(m); } o.position.set(p.c.x, p.c.y - base, p.c.z); o.rotation.y = p.yaw ?? 0; gr.add(o); this.moviles.push({ p, o, tramo: p.tramo, cae: 0 });
      } else if (p.t === 'tambor') { // parche tirante, aros de hierro y cuerdas en zigzag
        const t = new Talla(), o = new Group(), R = p.r; t.extra = [0, 1, 3]; t.tinte(0x9c3a2c).torno([[R * 0.8, -1.3], [R * 0.93, -0.7], [R, -0.12]], 16, { suave: false, tapas: false }); t.tinte(0x2a2440).torno([[0.01, -1.32], [R * 0.8, -1.3]], 16, { suave: false, tapas: false }); for (const [y, r] of [[-0.12, R], [-1.26, R * 0.81]]) t.tinte(0xe8a530).torno([[r, y - 0.1], [r + 0.1, y - 0.07], [r + 0.1, y + 0.07], [r, y + 0.1]], 16, { suave: false, tapas: false }); t.tinte(0xf0dcae); for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, b = ((k + (k % 2 ? 1 : -1) * 0.5) / 16) * Math.PI * 2, q = (g: number, r: number, y: number): V3 => v3(Math.sin(g) * r, y, Math.cos(g) * r); t.barra(q(a, R * 1.04, -0.2), q(b, R * 0.87, -1.2), 0.07); }
        const caja = new Mesh(t.geometria(), this.mat), f = new Talla(); f.extra = [0, 1, 3]; f.tinte(0xf6e4b8).torno([[R * 0.98, 0], [R * 0.6, 0.03], [0.01, 0.05]], 16, { suave: false, tapas: false }); const sol = new Talla(); sol.extra = [0, 1, 3]; sol.tinte(0x8c2c4c); en(sol, mt(0, 0.05, 0, -Math.PI / 2), () => escudo(sol, R * 0.4)); sol.torno([[R * 0.98, 0.02], [R * 0.97, 0.08], [R * 0.84, 0.08], [R * 0.83, 0.02]], 16, { suave: false, tapas: false }); const parche = new Mesh(f.geometria(), this.luz(P.tiempo, 0.85)); parche.add(new Mesh(sol.geometria(), this.mat)); caja.castShadow = true; o.add(parche, caja); o.position.set(p.c.x, p.c.y, p.c.z); gr.add(o); this.moviles.push({ p, o, tramo: p.tramo, cae: 0 });
      } else if (p.t === 'vapor') {
        const m = matVapor(), o = new Group(), t = new Talla(); m.uniforms.uTam.value.set(p.r * 2.4, p.alto, 1); for (let k = 0; k < 3; k++) { const q = new Mesh(new PlaneGeometry(p.r * 2.4, p.alto), m); q.position.y = p.alto / 2; q.rotation.y = (k * Math.PI) / 3; q.renderOrder = 4; o.add(q); } o.position.set(p.c.x, p.c.y, p.c.z);
        const marca = new Mesh(t.disco(0, 0.05, 0, p.r, 0.08, 20, 0.12).disco(0, 0.05, 0, p.r * 0.5, 0.08, 12, 0.1).geometria(), matLuz(P.vapor, 0.4)); marca.position.copy(o.position); gr.add(o, marca); this.moviles.push({ p, o, marca, tramo: p.tramo, cae: 0 });
      } else if (p.t === 'flota') {
        const t = new Talla(), n = 3; t.extra = [0, 1, 3]; for (let x = 0; x < n; x++) t.tinte(x % 2 ? 0x7d6a48 : 0x8f7a55).recta((x - 1) * (p.h.x * 2) / n, 0, 0, (p.h.x * 2) / n - 0.1, p.h.y * 2, p.h.z * 2); t.tinte(0x24243a); for (const s of [-1, 1]) t.recta(0, 0.02, s * (p.h.z - 0.35), p.h.x * 2 + 0.1, p.h.y * 2 + 0.12, 0.3);
        const o = new Mesh(t.geometria(), this.mat); o.castShadow = o.receiveShadow = true; o.position.set(p.c.x, p.c.y, p.c.z); gr.add(o); this.moviles.push({ p, o, tramo: p.tramo, cae: 0 });
      } else if (p.t === 'andamio') { // reja de hierro con cantoneras y cuatro cables que se estiran desde el techo
        const t = new Talla(), w = p.h.x; t.extra = [0, 1, 3]; for (let i = 0; i < 6; i++) t.tinte(i % 2 ? 0x5c5a74 : 0x6b6884).recta(((i + 0.5) / 6) * w * 2 - w, 0, 0, w / 3 - 0.09, p.h.y * 2 - 0.12, w * 2); t.tinte(0x24243a); for (const s of [-1, 1]) t.recta(0, 0, s * (w - 0.14), w * 2 + 0.12, p.h.y * 2 + 0.1, 0.32).recta(s * (w - 0.14), 0, 0, 0.32, p.h.y * 2 + 0.1, w * 2 + 0.12).recta(s * w * 0.4, -0.34, 0, 0.3, 0.34, w * 1.9);
        t.tinte(0x97815a); for (const x of [-1, 1]) for (const z of [-1, 1]) t.recta(x * (w - 0.2), 0.42, z * (w - 0.2), 0.3, 0.6, 0.3).torno([[0.26, 0.68], [0.3, 0.76], [0.2, 0.9], [0.06, 0.96]], 10, { cantos: [1, 2] }, x * (w - 0.2), 0, z * (w - 0.2));
        const o = new Mesh(t.geometria(), this.mat), k = new Talla(), alto = p.rec + 2; k.extra = [0, 1, 3]; k.tinte(0x2c2e40); for (const x of [-1, 1]) for (const z of [-1, 1]) k.recta(x * (w - 0.2), 0.5, z * (w - 0.2), 0.09, 1, 0.09); const cable = new Mesh(k.geometria(), this.mat); cable.name = 'cable'; cable.position.y = 0.9; cable.userData.alto = alto; o.castShadow = o.receiveShadow = true; o.frustumCulled = cable.frustumCulled = false; o.add(cable); o.position.set(p.c.x, p.c.y + p.y, p.c.z); gr.add(o); this.moviles.push({ p, o, tramo: p.tramo, cae: 0 });
      } else if (p.t === 'compuerta') { // dos hojas de hierro que se esconden adentro de la losa
        const o = new Group(), lx = p.h.x >= p.h.z, w = (lx ? p.h.x : p.h.z), l = (lx ? p.h.z : p.h.x); for (const s of [-1, 1]) { const t = new Talla(), n = 5; t.extra = [0, 1, 3]; for (let i = 0; i < n; i++) t.tinte(i % 2 ? 0x4a4866 : 0x5c5a7c).recta(s * ((i + 0.5) / n) * w, 0, 0, w / n - 0.12, p.h.y * 2, l * 2 - 0.1); t.tinte(0x24243a); for (const z of [-1, 1]) t.recta(s * w * 0.5, 0.06, z * l * 0.55, w, p.h.y * 2, 0.5); t.tinte(P.paja, 0.7).recta(s * 0.22, 0.1, 0, 0.4, p.h.y * 2, l * 2); const m = new Mesh(t.geometria(), this.mat); m.castShadow = m.receiveShadow = true; m.userData.s = s * w * 0.98; o.add(m); }
        o.rotation.y = lx ? 0 : Math.PI / 2; o.position.set(p.c.x, p.c.y, p.c.z); gr.add(o); this.moviles.push({ p, o, tramo: p.tramo, cae: 0 });
      } else if (p.t === 'viento') { const o = this.corriente(p); gr.add(o); if (p.acto) { o.visible = !p.quieto; this.moviles.push({ p, o, tramo: p.tramo, cae: 0 }); } }
      else if (p.t === 'prensa') {
        const o = new Group(), t = new Talla(); t.extra = [0, 1, 8]; t.bisel = 0.16; t.tinte(0x3a3c52).recta(0, 0, 0, p.h.x * 2, p.h.y * 2, p.h.z * 2).tinte(0x191a26).recta(0, p.h.y + 0.25, 0, p.h.x * 1.5, 0.5, p.h.z * 1.5).recta(0, p.h.y + 8, 0, Math.min(1.4, p.h.x * 0.5), 16, Math.min(1.4, p.h.z * 0.5)); t.tinte(P.paja, 0.55); for (const y of [-0.55, 0.55]) t.recta(0, y * p.h.y, 0, p.h.x * 2 + 0.14, 0.2, p.h.z * 2 + 0.14); t.tinte(0x7a8099); for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const f = (k - 2) / 2.4; t.remache(v3(f * p.h.x, 0, s * p.h.z), v3(0, 0, s), 0.13).remache(v3(s * p.h.x, 0, f * p.h.z), v3(s), 0.13); } for (let k = 0; k < 9; k++) t.recta(0, p.h.y + 1.2 + k * 1.6, 0, Math.min(1.7, p.h.x * 0.64), 0.3, Math.min(1.7, p.h.z * 0.64));
        const m = new Mesh(t.geometria(), this.mat); m.castShadow = m.receiveShadow = true; const d = new Talla().recta(0, -p.h.y + 0.03, 0, p.h.x * 2 + 0.24, 0.2, p.h.z * 2 + 0.24); // asoma por abajo y por los lados: ninguna cara queda pegada a otra
         o.add(m, new Mesh(d.geometria(), this.luz(P.bronce, 0.95))); o.position.set(p.c.x, p.c.y + p.y, p.c.z); gr.add(o);
        const mk = new Talla(), y = p.c.y - p.h.y + 0.03; for (const s of [-1, 1]) { mk.recta(p.c.x + s * (p.h.x - 0.1), y, p.c.z, 0.16, 0.06, p.h.z * 2); mk.recta(p.c.x, y, p.c.z + s * (p.h.z - 0.1), p.h.x * 2, 0.06, 0.16); mk.barra(v3(p.c.x - p.h.x * 0.6, y, p.c.z + s * p.h.z * 0.6), v3(p.c.x + p.h.x * 0.6, y, p.c.z - s * p.h.z * 0.6), 0.14, 0.05); }
        const marca = new Mesh(mk.geometria(), matLuz(P.peligro, 1.2)); gr.add(marca); this.moviles.push({ p, o, marca, tramo: p.tramo, cae: 0 });
      } else if (p.t === 'cuchilla') {
        const o = new Group(), t = new Talla(); t.extra = [0, 1, 3]; const L = p.largo, w = 1.3; t.tinte(0x9aa0b4); // hoja: lomo grueso y dos filos
        for (const s of [-1, 1]) { t.cuad(v3(0, 0.14, 0.8), v3(0, 0.1, L), v3(s * w * 0.5, 0, L - 1.6), v3(s * w * 0.6, 0, 0.8)); t.cuad(v3(0, -0.14, 0.8), v3(s * w * 0.6, 0, 0.8), v3(s * w * 0.5, 0, L - 1.6), v3(0, -0.1, L)); t.cuad(v3(0, 0.14, 0.8), v3(s * w * 0.6, 0, 0.8), v3(s * w * 0.5, 0, L - 1.6), v3(0, 0.1, L)); t.cuad(v3(0, -0.14, 0.8), v3(0, -0.1, L), v3(s * w * 0.5, 0, L - 1.6), v3(s * w * 0.6, 0, 0.8)); }
        t.extra = [0, 1, 8]; t.tinte(0x34374c).torno([[0.5, -0.72], [0.8, -0.6], [0.88, -0.3], [0.88, 0.3], [0.8, 0.6], [0.5, 0.72], [0.2, 0.86], [0.01, 0.9]], 20, { cantos: [1, 2, 3, 4, 5] }).tubo([v3(0, 0, 0.5), v3(0, 0, 1.2), v3(0, 0, 2.3)], [[0.62, 0.3], [0.5, 0.24], [0.1, 0.16]], 10, { pasos: 3, e: 3 }); t.tinte(P.paja, 0.6); cincho(t, -0.12, 0.88, 0.24, 0.07, 20); remaches(t, 8, 0.95, 0, 0.08); const m = new Mesh(t.geometria(), this.mat); m.castShadow = true; const f = new Talla(); for (const s of [-1, 1]) f.barra(v3(s * w * 0.6, 0, 0.8), v3(s * w * 0.5, 0, L - 1.6), 0.09); f.barra(v3(w * 0.5, 0, L - 1.6), v3(0, 0, L), 0.09).barra(v3(-w * 0.5, 0, L - 1.6), v3(0, 0, L), 0.09); o.add(m, new Mesh(f.geometria(), this.luz(P.bronce, 0.95))); o.position.set(p.c.x, p.c.y, p.c.z); gr.add(o); this.moviles.push({ p, o, tramo: p.tramo, cae: 0 });
      } else if (p.t === 'fragil') {
        const t = new Talla(); t.extra = [0, 1, 3]; const n = 3; for (let x = 0; x < n; x++) for (let z = 0; z < n; z++) { t.tinte((x + z) % 2 ? 0x8a7a5c : 0x9c8a66); t.recta((x - 1) * (p.h.x * 2) / n, -0.02 * ((x * z) % 2), (z - 1) * (p.h.z * 2) / n, (p.h.x * 2) / n - 0.08, p.h.y * 2, (p.h.z * 2) / n - 0.08); }
        const m = new Mesh(t.geometria(), this.mat); m.position.set(p.c.x, p.c.y, p.c.z); m.castShadow = m.receiveShadow = true; gr.add(m); this.moviles.push({ p, o: m, tramo: p.tramo, cae: 0 });
      }
    }
    for (const w of this.g.lev.puertas) { if (w.tramo !== i) continue; const t = new Talla(), a = (w.q * Math.PI) / 2; for (let x = -2.6; x <= 2.7; x += 0.866) { t.tubo([v3(x, 0.1, 0), v3(x, 5.5, 0)], [0.12, 0.12], 8, { pasos: 1, arriba: v3(0, 0, 1) }); en(t, mt(x, 0.5, 0, Math.PI), () => t.torno([[0.12, 0], [0.24, 0.1], [0.01, 0.55]], 8, { suave: false, cantos: true })); t.torno([[0.12, 2.5], [0.2, 2.6], [0.2, 2.8], [0.12, 2.9]], 8, {}, x); } for (const y of [1.2, 4]) t.tubo([v3(-3, y, 0), v3(3, y, 0)], [0.1, 0.1], 7, { pasos: 1 }); const m = new Mesh(t.geometria(), this.luz(P.encierro, 1.5)); m.rotation.y = a; m.position.set(w.solido.c.x, w.p.y, w.solido.c.z); m.visible = false; gr.add(m); this.puertas.push({ o: m, on: false, t: 1, w, tramo: i }); }
  }
  /** La superficie y, si la marea la mueve, su marca en los muros: hasta dónde sube y dónde descansa. */
  private agua(p: Extract<Peligro, { t: 'agua' }>, gr: Group): void {
    const b = p.caja, w = b.max.x - b.min.x, l = b.max.z - b.min.z, x = (b.min.x + b.max.x) / 2, z = (b.min.z + b.max.z) / 2, v = this.g.castillo.tramos[p.tramo], B = v.vols.find((q) => x > q.min.x && x < q.max.x && z > q.min.z && z < q.max.z && p.y > q.min.y - 9) ?? v.vols[0], m = matAgua({ borde: new Vector4(b.min.x, b.min.z, b.max.x, b.max.z), techo: v.dato.exterior ? -1e3 : B.max.y - 1.5, linea: new Vector2(...this.yy.get(p.tramo)!), cajas: this.g.mundo.solidos.filter((s) => s.tramo === p.tramo && !s.movil && s.mat !== 'invisible' && s.ejes[1].y > 0.99 && s.c.y + s.h.y > p.baja - 0.2 && s.c.y - s.h.y < b.max.y && s.c.x > b.min.x - 1 && s.c.x < b.max.x + 1 && s.c.z > b.min.z - 1 && s.c.z < b.max.z + 1 && s.h.x * s.h.z < (w * l) / 9).sort((q, r) => r.h.x * r.h.z - q.h.x * q.h.z).slice(0, 8).map((s) => { const g = Math.abs(s.ejes[0].x) > 0.7; return { c: new Vector4(s.c.x, s.c.z, g ? s.h.x : s.h.z, g ? s.h.z : s.h.x), y: new Vector2(s.c.y - s.h.y, s.c.y + s.h.y) }; }) }); m.uniforms.uCorre.value.set(p.dir.x, 0, p.dir.z).multiplyScalar(p.vel);
    const o = new Mesh(new PlaneGeometry(w, l).rotateX(-Math.PI / 2), m); o.position.set(x, p.y, z); o.renderOrder = 3; gr.add(o); this.aguas.push({ p, o, tramo: p.tramo }); if (b.max.y - p.baja < 1) return;
    const t = new Talla(); for (const [y, g] of [[b.max.y, 0.16], [p.baja + 0.12, 0.08]]) for (const s of [-1, 1]) { t.recta(x + s * (w / 2 - 0.03), y, z, 0.08, g, l); t.recta(x, y, z + s * (l / 2 - 0.03), w, g, 0.08); }
    for (const s of [-1, 1]) for (let k = 1; k < 5; k++) for (const n of [-0.3, 0, 0.3]) t.recta(x + s * (w / 2 - 0.03), p.baja + ((b.max.y - p.baja) * k) / 5, z + n * l, 0.08, 0.08, 1.1); gr.add(new Mesh(t.geometria(), this.marcas));
  }
  private corriente(p: Extract<Peligro, { t: 'viento' }>): Group {
    const b = p.caja, s = resta(b.max, b.min), c = por(mas(b.min, b.max, 1), 0.5), d = p.vel < 0 ? por(p.dir, 1) : p.dir, L = Math.abs(d.x) * s.x + Math.abs(d.y) * s.y + Math.abs(d.z) * s.z, o = new Group();
    const ls = d.y > 0.5 ? [v3(1), v3(0, 0, 1)] : Math.abs(d.z) > 0.5 ? [v3(1), v3(0, 1, 0)] : [v3(0, 0, 1), v3(0, 1, 0)];
    ls.forEach((e, n) => { const w = Math.abs(e.x) * s.x + Math.abs(e.y) * s.y + Math.abs(e.z) * s.z, otro = ls[1 - n], ow = Math.abs(otro.x) * s.x + Math.abs(otro.y) * s.y + Math.abs(otro.z) * s.z, m = matViento(); m.uniforms.uTam.value.set(w, L, 1); m.uniforms.uVel.value = Math.max(6, Math.abs(p.vel)) * 1.2; for (const k of [-0.42, 0.42]) { const q = new Mesh(new PlaneGeometry(w, L), m); const z = cruz(e, d); this.mt.makeBasis(new Vector3(e.x, e.y, e.z), new Vector3(d.x, d.y, d.z), new Vector3(z.x, z.y, z.z)); q.quaternion.setFromRotationMatrix(this.mt); const pp = mas(c, otro, k * ow); q.position.set(pp.x, pp.y, pp.z); q.renderOrder = 2; o.add(q); } });
    if (d.y > 0.5 && p.vel > 0) { // de dónde sale: una rejilla de latón en el piso, con el aire claro debajo
      const e = Math.min(s.x, s.z) / 2 - 0.1, h = this.g.mundo.rayo(v3(c.x, b.min.y + 1.2, c.z), v3(0, -1, 0), 2.6), firme = h && h.n.y > 0.98 && !h.s.movil && h.s.mat !== 'invisible' && [[-1, -1], [1, 1], [-1, 1], [1, -1]].every(([i, k]) => { const q = this.g.mundo.rayo(v3(c.x + i * e, h.p.y + 0.6, c.z + k * e), v3(0, -1, 0), 1); return !!q && Math.abs(q.p.y - h.p.y) < 0.05; });
      if (h && firme) { const y = h.p.y, t = new Talla(), l = new Talla(); t.extra = [0, 1, 8]; l.extra = [0, 1, 3]; t.tinte(P.paja, 0.75); for (const k of [-1, 1]) t.recta(c.x + k * e, y + 0.05, c.z, 0.24, 0.12, e * 2 + 0.24).recta(c.x, y + 0.05, c.z + k * e, e * 2, 0.12, 0.24); t.tinte(0x55597a); const n = Math.max(4, Math.round(e * 3)); for (let i = 1; i < n; i++) t.recta(c.x - e + (i / n) * 2 * e, y + 0.045, c.z, 0.12, 0.07, e * 2); l.recta(c.x, y + 0.012, c.z, e * 2, 0.015, e * 2); o.add(new Mesh(t.geometria(), this.mat), new Mesh(l.geometria(), this.luz(P.cobre, 0.9))); }
    } return o;
  }
  /** La señal que suelta un jefe: el mismo refuerzo, con una columna de luz para encontrarlos desde la otra punta. */
  soltarSol(): void { for (const d of this.g.lev.discos) { if (!d.sol || this.discos.some((x) => x.d === d)) continue; const m = new Mesh(this.formas.gd, this.oro), t = new Talla(); t.extra = [0, 1, 3]; t.prisma(0, 0.4, 0, 0.5, 0.5, 0.1, 0.1, 16); const luz = new Mesh(t.geometria(), matHaz(P.solCima, 0.55)); luz.renderOrder = 4; m.scale.setScalar(1.35); m.position.set(d.p.x, d.p.y, d.p.z); m.add(luz); this.grupo(d.tramo).add(m); this.discos.push({ o: m, d, tramo: d.tramo }); } }
  private *sueltos(i: number): Generator<void, void> {
    const { gd, gv, ga, gp, gh } = this.formas, L = this.g.lev, gr0 = this.grupo(i);
    for (const a of L.altares) if (a.tramo === i) { const b = new Mesh(gp, this.mat), m = new Mesh(gh, this.luz(P.impulsoF, 1.8)); b.castShadow = true; b.position.set(a.p.x, a.p.y, a.p.z); m.position.set(a.p.x, a.p.y + 2.1, a.p.z); gr0.add(b, m); this.altares.push({ o: m, a, tramo: i }); this.focos.push({ p: mas(a.p, v3(0, 1, 0), 2.4), h: P.impulsoF, k: 130, tramo: i }); }
    for (const s of L.sellos) if (s.tramo === i) { // un arco de piedra con el paso tapado por luz; arriba, el icono de la prueba
      const f = v3(Math.sin(s.yaw), 0, Math.cos(s.yaw)), r = v3(f.z, 0, -f.x), Y = v3(0, 1, 0), en = (x: number, y: number, z: number): V3 => mas(mas(mas(s.p, r, x), Y, y), f, z), t = new Talla(), g = new Talla(); t.extra = [0, 1, 3]; t.tinte(0x1a1b28); for (const x of [-1, 1]) t.caja(en(x * 1.75, 2.1, 0), [r, Y, f], v3(0.35, 2.1, 0.5)); t.caja(en(0, 4.45, 0), [r, Y, f], v3(2.3, 0.35, 0.6)); for (const x of [-1, 1]) t.barra(en(x * 2.1, 4.7, 0), en(x * 0.5, 6.4, 0), 0.4); gr0.add(new Mesh(t.geometria(), this.mat));
      g.extra = [0, 1, 3]; g.caja(en(0, 2.05, 0), [r, Y, f], v3(1.38, 2.05, 0.04)); const m = new Mesh(g.geometria(), new MeshBasicMaterial({ color: s.vuelta ? P.salida : P.impulso, transparent: true, opacity: 0.72 })), l = new Talla(); if (s.k === 'cadena') { for (const x of [-0.7, 0, 0.7]) l.barra(en(x - 0.25, 5.1, 0.3), en(x + 0.25, 6, 0.3), 0.16); } else if (s.k === 'riel') l.barra(en(-0.7, 6, 0.3), en(0.7, 6, 0.3), 0.14).barra(en(-0.7, 5, 0.3), en(0.7, 5, 0.3), 0.14).barra(en(-0.6, 6, 0.3), en(0.6, 5, 0.3), 0.12).barra(en(0.6, 6, 0.3), en(-0.6, 5, 0.3), 0.12); else l.barra(en(-0.7, 5, 0.3), en(0.7, 5, 0.3), 0.14).barra(en(0, 5.3, 0.3), en(0, 6.2, 0.3), 0.14).barra(en(0, 6.2, 0.3), en(-0.4, 5.8, 0.3), 0.14).barra(en(0, 6.2, 0.3), en(0.4, 5.8, 0.3), 0.14);
      gr0.add(m, new Mesh(l.geometria(), this.luz(s.vuelta ? P.salida : P.impulsoF, 1.6))); this.sellos.push({ o: m, s, tramo: i }); this.focos.push({ p: en(0, 2.6, 2), h: s.vuelta ? P.salida : P.impulso, k: 90, tramo: i });
    }
    for (const r of L.rieles) if (r.tramo === i) { yield; const m = matRiel(P.riel); gr0.add(new Mesh(yield* tallandoRiel(r), m)); this.rieles.push({ r, m, tramo: i }); }
    for (const b of L.barras) if (b.tramo === i) { yield; const o = new Group(), q = tallarBarra(b, sosten(this.g.mundo, b) ?? [], this.g.castillo.tramos[i].region), m = new Mesh(q.cuerpo, this.mat); m.castShadow = true; o.add(m); if (q.luz) o.add(new Mesh(q.luz, this.luz(P.solCima, 1.8))); gr0.add(o); this.barras.push({ b, o, tramo: i }); }
    for (const d of L.discos) { if (d.tramo !== i) continue; const m = d.t === 'carta' ? new Mesh(naipe(), this.oro) : new Mesh(d.t === 'tiempo' ? gd : gv, d.t === 'tiempo' ? this.oro : this.verde); m.position.set(d.p.x, d.p.y, d.p.z); gr0.add(m); this.discos.push({ o: m, d, tramo: i }); }
    for (const a of L.anclas) { if (a.tramo !== i) continue; const m = new Mesh(ga, this.luz(P.gancho, 1.25)); m.position.set(a.p.x, a.p.y, a.p.z); gr0.add(m); this.anclas.push({ o: m, p: a.p, tramo: i }); }
    for (const { a, tramo } of L.adornos) {
      if (tramo !== i) continue; yield; const t = new Talla(); if (a.t === 'brasa') { t.recta(a.p.x, a.p.y, a.p.z, a.e.x, a.e.y, a.e.z); this.grupo(tramo).add(new Mesh(t.geometria(), this.fundido)); this.focos.push({ p: mas(a.p, v3(0, 1, 0), 1.5), h: P.peligro, k: a.d === 'horno' ? 75 : Math.min(260, 40 + 14 * a.e.x * a.e.z), tramo }); }
      else if (a.t === 'ventana') { t.recta(a.p.x, a.p.y, a.p.z, a.e.x, a.e.y, a.e.z); this.grupo(tramo).add(new Mesh(t.geometria(), this.luz(P.solCima, 1.6))); this.focos.push({ p: a.p, h: P.solCima, k: 60, tramo }); }
      else if (a.t === 'altar') { t.prisma(0, 0, 0, 1.5, 0.5, 1.2, 0.36, 6.4).prisma(0, 6.4, 0, 1.2, 0.36, 0.05, 0.05, 1.6); const gr = new Group(), f = new Talla().recta(0, 3.6, 0, 0.16, 5.6, 0.62).disco(0, 0.05, 0, 3.2, 0.1, 40, 0.12); gr.add(new Mesh(t.geometria(), this.mat), new Mesh(f.geometria(), this.luz(P.hilo, 2))); gr.position.set(a.p.x, a.p.y, a.p.z); gr.rotation.y = a.yaw ?? 0; this.grupo(tramo).add(gr); this.altar = gr; this.altarP = a.p; this.focos.push({ p: mas(a.p, v3(0, 1, 0), 4), h: P.hilo, k: 500, tramo }); }
    }
  }
  /** Lleva a la vista el estado de la simulación. */
  actualizar(dt: number, ojo: V3): void { this.crece(this.g);
    for (const q of this.portales) { const u = q.m.uniforms.uCierra, meta = this.g.director.encuentro?.cierre && this.g.director.encuentro.tramo === q.tramo ? 1 : 0; u.value += (meta - u.value) * Math.min(1, dt * 4); }
    const g = this.g, paso = g.castillo.tramos[g.tramo].paso; if (this.cola.length) { const i = this.cola.shift()!; if (g.castillo.tramos[i]) this.sumar(i); } else if (!this.asentado) this.asienta(14); else if (this.prisa) this.labra(14); else if (++this.turno % 2 === 0) { if (this.sobran.length) this.olvida(this.sobran.pop()!); else this.labra(3, 5); }
    if (this.cerca !== paso) { this.cerca = paso; if (this.asentado) this.acaba(1); this.entibia(); for (const [i, gr] of this.porTramo) { const d = Math.abs((g.castillo.tramos[i]?.paso ?? 1e9) - paso), m = gr.userData.piedra as Mesh, f = gr.userData.fondo as Mesh; gr.userData.d = d; m.castShadow = d < 4; f.visible = d < 4; /* lo de adentro, si no se va a ver, ni se cuelga: Three recorre todo lo colgado en cada cuadro */ if (d < 2) (gr.userData.fuera as Group).add(gr); else gr.removeFromParent(); if (this.atras(i) && !this.faltan.has(i) && !this.sobran.includes(i)) this.sobran.push(i); } }
    for (const [i, gr] of this.porTramo) { const d = gr.userData.d as number; gr.visible = d < 1 || (d < 2 && this.asoma(i, ojo)); } // de lejos alcanza con la piedra
    if (this.aro) { this.aro.position.x = ojo.x; this.aro.position.z = ojo.z; this.aro.visible = Math.abs(ojo.y - g.record) < 90; this.aro.rotation.y += dt * 0.3; } for (const { o, a } of this.altares) { o.visible = !a.usado; o.rotation.y += dt * 1.4; o.position.y = a.p.y + 2.1 + Math.sin(U.uT.value * 2) * 0.12; }
    for (const { o, s } of this.sellos) { o.visible = !s.usado; (o.material as MeshBasicMaterial).opacity = (s.vuelta || g.director.limpios.has(s.tramo) ? 0.62 : 0.2) + 0.12 * Math.sin(U.uT.value * 3); }
    for (const { b, o, tramo } of this.barras) { const k = g.t - b.toca.t; o.position.y = k < 1.4 && !b.fuera && g.castillo.tramos[tramo]?.region !== 'temple' ? -0.0045 * Math.min(14, Math.abs(b.toca.v)) * Math.exp(-k * 4.5) * Math.cos(k * 30) : 0; } // cede un poco al agarrarla
    for (const { r, m } of this.rieles) m.uniforms.uVibra.value.set(r.vibra.s, r.vibra.v, g.t - r.vibra.t, 1);
    for (const { p, o } of this.aguas) o.position.y = p.y; const mueve = g.marea > 0.002 && g.marea < 0.998 ? 1 : 0; this.marcas.uniforms.uC.value.set(P.cobre).multiplyScalar(0.85 + mueve * (0.7 + 0.6 * Math.sin(U.uT.value * 7))); // las marcas laten mientras la marea se mueve
    for (const m of this.moviles) {
      const p = m.p; if (Math.abs((g.castillo.tramos[m.tramo]?.paso ?? 1e9) - paso) > 1) continue;
      if (p.t === 'prensa') { m.o.position.y = p.c.y + p.y + (p.avisa > 0.4 && !p.baja ? Math.sin(g.t * 70) * 0.03 : 0); (m.marca!.material as any).uniforms.uC.value.set(P.peligro).multiplyScalar(0.25 + 2.2 * p.avisa); }
      else if (p.t === 'compuerta') for (const h of m.o.children) { h.position.x = (h.userData.s as number) * p.k; h.visible = p.k < 0.99; }
      else if (p.t === 'flota') m.o.position.y = p.c.y + p.y; else if (p.t === 'viento') m.o.visible = !p.quieto; else if (p.t === 'andamio') { m.o.position.y = p.c.y + p.y; const q = m.o.children[0]; q.scale.y = Math.max(0.4, q.userData.alto - p.y - 0.6); }
      else if (p.t === 'tambor' && p.forma) { const k = Math.exp(-p.toca * 6) * Math.cos(p.toca * 26), a = m.o.children[0]; a.scale.set(1 + 0.16 * k, 1 - 0.3 * k, 1 + 0.16 * k); } else if (p.t === 'tambor') m.o.children[0].position.y = -0.34 * Math.exp(-p.toca * 7) * Math.cos(p.toca * 34);
      else if (p.t === 'vapor') { const k = p.on ? 1 : p.avisa * 0.16, u = ((m.o.children[0] as Mesh).material as ShaderMaterial).uniforms.uK; u.value += (k - u.value) * Math.min(1, dt * (p.on ? 9 : 5)); (m.marca!.material as any).uniforms.uC.value.set(P.vapor).multiplyScalar(0.12 + 0.6 * p.avisa + (p.on ? 0.3 : 0)); }
      else if (p.t === 'cuchilla') { const z = por(resta(p.punta, p.c), 1 / p.largo), n = cruz(p.u, p.w), x = cruz(n, z); this.mt.makeBasis(new Vector3(x.x, x.y, x.z), new Vector3(n.x, n.y, n.z), new Vector3(z.x, z.y, z.z)); m.o.quaternion.setFromRotationMatrix(this.mt); }
      else if (p.t === 'fragil') { if (p.rota > 0) { m.cae += dt; m.o.position.y = p.c.y - 11 * m.cae * m.cae; m.o.rotation.z = m.cae * 0.5; m.o.visible = m.cae < 1.6; } else { m.cae = 0; m.o.visible = true; m.o.rotation.z = 0; const s = p.pisada > 0 ? 0.05 : 0; m.o.position.set(p.c.x + Math.sin(g.t * 90) * s, p.c.y - p.pisada * 0.2, p.c.z + Math.cos(g.t * 77) * s); } }
    }
    for (const w of this.puertas) { const on = w.w.solido.on; if (on !== w.on) { w.on = on; w.t = 0; } w.t = Math.min(1, w.t + dt / (on ? 0.18 : 0.35)); w.o.visible = on || w.t < 1; w.o.position.y = w.w.p.y + (on ? (1 - w.t * w.t) * 6 : w.t * 6); }
    for (const d of this.discos) { const v = d.d; d.o.visible = !v.tomado; d.o.rotation.y = v.t === 'tiempo' ? Math.floor(U.uT.value * 4) * 0.4 + Math.min(1, (U.uT.value * 4) % 1 * 4) * 0.4 : U.uT.value * 1.6; d.o.position.y = v.p.y + Math.sin(U.uT.value * 2 + v.id) * 0.12; }
    for (const a of this.anclas) a.o.rotation.y = Math.atan2(ojo.x - a.p.x, ojo.z - a.p.z); if (this.altar) this.altar.children[1].position.y = Math.sin(U.uT.value * 1.4) * 0.1;
  }
  /** Altura del agua que tapa un punto, o null si está al aire. */
  sobre(p: { x: number; y: number; z: number }): number | null { for (const { p: a } of this.aguas) { const b = a.caja; if (p.y < a.y && p.y > b.min.y - 0.4 && p.x > b.min.x && p.x < b.max.x && p.z > b.min.z && p.z < b.max.z) return a.y; } return null; }
  liberar(): void { for (const gr of this.porTramo.values()) if (!gr.parent) (gr.userData.fuera as Group).add(gr); vaciar(this.raiz, null); }
}
/** La misma malla, solo a la profundidad y antes que nada: así cada píxel de piedra se calcula una sola vez. */
const SOLO_FONDO = new MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 1 });
const fondo = (m: Mesh): Mesh => { const o = new Mesh(m.geometry, SOLO_FONDO); o.matrixAutoUpdate = false; o.renderOrder = -2; return o; };
/** Libera las mallas de un grupo, salvo las que comparten todos los tramos. */
function vaciar(o: Object3D, menos: ReturnType<typeof sueltas> | null): void { const no = new Set<unknown>(menos ? Object.values(menos) : []); o.traverse((x) => { const m = x as Mesh; if (!m.isMesh) return; if ('isInstancedMesh' in m) (x as InstancedMesh).dispose(); if (!no.has(m.geometry) && !m.geometry.userData.compartida) { m.geometry.userData.suelta = true; m.geometry.dispose(); } }); }
/** Lo que devuelve tiempo: un refuerzo de señal. Un rayo entre cuatro ondas de antena. */
function refuerzo(): Talla {
  const t = new Talla(); t.placa([[0.1, 0.62], [-0.3, -0.06], [-0.05, -0.06], [-0.14, -0.62], [0.3, 0.12], [0.05, 0.12], [0.3, 0.62]].reverse() as [number, number][], 0.2, 0.05);
  t.extra = [1, 0, 0]; for (const s of [0, Math.PI]) for (const [r, w] of [[0.56, 0.72], [0.8, 0.62]]) for (let i = 0; i < 6; i++) { const a = s + (i / 6 - 0.5) * 2 * w, b = s + ((i + 1) / 6 - 0.5) * 2 * w; t.barra(v3(Math.cos(a) * r, Math.sin(a) * r, 0), v3(Math.cos(b) * r, Math.sin(b) * r, 0), 0.1, 0.14); } t.extra = [0, 0, 0]; return t;
}
/** Las piezas que se repiten: disco de tiempo, gema de vida, ancla y altar. */
function sueltas(): { gd: BufferGeometry; gv: BufferGeometry; ga: BufferGeometry; gp: BufferGeometry; gh: BufferGeometry } {
  const gd = refuerzo().geometria(), gv = new Talla().prisma(0, 0, 0, 0.7, 0.7, 0.02, 0.02, 0.75).prisma(0, -0.75, 0, 0.02, 0.02, 0.7, 0.7, 0.75).geometria(), ta = new Talla(), tp = new Talla(), th = new Talla();
  ta.tubo(Array.from({ length: 9 }, (_, k) => { const a = -2.5 + (k / 8) * 4.1; return v3(Math.sin(a) * 0.72, Math.cos(a) * 0.72, 0); }), [0.03, 0.09, 0.115, 0.1, 0.09], 9, { pasos: 2, arriba: v3(0, 0, 1) }).tubo([v3(0, 0.7, 0), v3(0, 1.9, 0)], [0.085, 0.06], 8, { pasos: 1 }).torno([[0.08, 0.86], [0.17, 0.92], [0.17, 1.02], [0.08, 1.08]], 12, { cantos: [1, 2] });
  tp.extra = [0, 1, 3]; tp.tinte(0x4c4866).torno([[1.24, 0], [1.24, 0.14], [1.08, 0.18], [1.02, 0.3], [0.7, 0.36], [0.46, 0.5], [0.34, 0.74], [0.32, 0.96], [0.44, 1.16], [0.7, 1.3], [0.78, 1.34], [0.78, 1.46], [0.66, 1.5], [0.2, 1.44]], 20, { cantos: [1, 2, 3, 10, 11, 12] }); tp.extra = [0, 1, 8]; tp.tinte(P.paja, 0.6); cincho(tp, 0.78, 0.33, 0.12, 0.06, 18); for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2, q = (r: number, y: number): V3 => v3(Math.sin(a) * r, y, Math.cos(a) * r); tp.tubo([q(0.98, 0.3), q(0.7, 0.56), q(0.46, 0.86), q(0.6, 1.14), q(0.86, 1.28)], [0.07, 0.065, 0.05, 0.05, 0.015], 7, { pasos: 4 }); }
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; th.barra(v3(Math.sin(a) * 0.45, -0.4, Math.cos(a) * 0.45), v3(Math.sin(a) * 0.2, 0.7, Math.cos(a) * 0.2), 0.2, 0.07); } return { gd, gv, ga: ta.geometria(), gp: tp.geometria(), gh: th.geometria() };
}
/** Un riel con su forma: eslabones, canaleta de dos bordes o filo. Los pies van a la altura de la curva. */
export function tallarRiel(r: Riel): BufferGeometry { const f = tallandoRiel(r); let q = f.next(); while (!q.done) q = f.next(); return q.value; }
function* tallandoRiel(r: Riel): Generator<void, BufferGeometry> {
  const t = new Talla(), paso = r.k === 'cadena' ? 0.62 : 1.1, n = Math.max(1, Math.round(r.largo / paso)); t.tinte(0xffffff);
  for (let i = 0; i < n; i++) { if (i % 12 === 11) yield;
    const a = (i / n) * r.largo, b = ((i + 1) / n) * r.largo, p = enRiel(r, a).p, q = i + 1 === n && !r.cerrado ? r.ps[r.ps.length - 1] : enRiel(r, b).p, u = resta(q, p), l = Math.hypot(u.x, u.z) || 1, L = v3(-u.z / l, 0, u.x / l), en = (o: V3, x: number, y: number): V3 => v3(o.x + L.x * x, o.y + y, o.z + L.z * x), pon = (luz: number): Talla => { t.extra = [(a + b) / 2, luz, 0]; return t; };
    if (r.k === 'cadena') { const c = i % 2 ? 0.17 : 0.07; for (const s of [-1, 1]) pon(0).barra(en(p, s * c, -0.12), en(q, s * c, -0.12), 0.1, 0.13); pon(1).barra(en(p, 0, -0.035), en(q, 0, -0.035), i % 2 ? 0.09 : 0.2, 0.05); }
    else if (r.k === 'canaleta') { pon(0).barra(en(p, 0, -0.14), en(q, 0, -0.14), 0.62, 0.1); for (const s of [-1, 1]) { pon(0).barra(en(p, s * 0.34, -0.04), en(q, s * 0.34, -0.04), 0.1, 0.24); pon(1).barra(en(p, s * 0.34, 0.1), en(q, s * 0.34, 0.1), 0.08, 0.05); } }
    else { pon(0).barra(en(p, 0, -0.24), en(q, 0, -0.24), 0.1, 0.34); pon(1).barra(en(p, 0, -0.04), en(q, 0, -0.04), r.k === 'hilo' ? 0.07 : 0.14, 0.07); }
  }
  if (r.k !== 'hilo' && !r.cerrado) for (const [s, d] of [[0, 1], [r.largo, -1]]) { const { p, t: f } = enRiel(r, s), L = v3(-f.z, 0, f.x); t.extra = [s, 1, 0]; for (const x of [-1, 1]) t.barra(mas(mas(p, L, x * 0.75), f, d * 0.9), mas(p, v3(0, 0.02, 0), 1), 0.12, 0.08); } // una punta de flecha dice por dónde se entra
  yield; return t.geometria();
}
/** Iconos de recompensa de cada rama: disco dentado (tiempo), gota (vida) y hoja (filo). */
function glifo(t: Talla, k: string, o: V3, r: V3, f: V3): void {
  const Y = v3(0, 1, 0), en = (x: number, y: number): V3 => mas(mas(o, r, x), Y, y); t.extra = [0, 1, 3];
  if (k === 'tiempo') { for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, b = ((i + 1) / 12) * Math.PI * 2; t.barra(en(Math.sin(a), Math.cos(a)), en(Math.sin(b), Math.cos(b)), 0.2); if (i % 2) t.barra(en(Math.sin(a), Math.cos(a)), en(Math.sin(a) * 1.35, Math.cos(a) * 1.35), 0.16); } t.barra(en(0, 0), en(0, 0.7), 0.16).barra(en(0, 0), en(0.5, 0), 0.16); }
  else if (k === 'vida') { const p = [en(0, 1.35), en(0.85, -0.2), en(0, -1.05), en(-0.85, -0.2)]; p.forEach((a, i) => t.barra(a, p[(i + 1) % 4], 0.22)); t.barra(en(0, 0.5), en(0, -0.6), 0.2).barra(en(-0.42, -0.05), en(0.42, -0.05), 0.2); }
  else { t.barra(en(-1, -1), en(1.1, 1.2), 0.32, 0.12).barra(en(-0.9, -0.35), en(-0.35, -0.95), 0.2); }
}
