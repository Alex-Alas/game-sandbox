// Piezas y héroe de «maqueta»: facetas lisas. render.ts arma cada modelo con primitivas suaves; acá (hook modelo()) se les baja
// la resolución (cilindros de 6–8 lados, esferas de 6×4, anillos de 4 lados) manteniendo radios y alturas —misma silueta base y
// misma hitbox— y se les pinta un color plano por cara con una pequeña variación de valor y un oscurecido hacia el suelo
// (oclusión horneada). Para gastar pocas llamadas de dibujo, todo lo que no lleva marca `userData.rol` se FUNDE en una sola malla
// por pieza (el color de cada material se hornea en los vértices); lo que lleva marca queda suelto, porque la pose de anticipación
// lo mueve. Los detalles que se suman van DENTRO del grupo (se mueven y se deforman con la pieza).
import * as THREE from 'three';
import type { MatEm, ModeloId } from '../tipos.ts';
import { Fusion, hsl, type RGB } from './geo.ts';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const lados = (n: number) => n <= 6 ? Math.max(4, n) : n <= 10 ? 6 : n <= 14 ? 7 : 8;

// Un hash estable de un punto (el mismo triángulo siempre sale con la misma variación)
const hash = (x: number, y: number, z: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };

// Geometría de baja resolución con los mismos radios/alturas; null si no hace falta tocarla
function bajar(geo: THREE.BufferGeometry, hero: boolean): THREE.BufferGeometry | null {
  const p = (geo as THREE.BufferGeometry & { parameters: Record<string, number | boolean> }).parameters;
  const extra = hero ? 1 : 0;
  switch (geo.type) {
    case 'CylinderGeometry': return new THREE.CylinderGeometry(p.radiusTop as number, p.radiusBottom as number, p.height as number, lados(p.radialSegments as number) + extra, 1, p.openEnded as boolean, Math.PI / 2);
    case 'ConeGeometry': return new THREE.ConeGeometry(p.radius as number, p.height as number, Math.min(lados(p.radialSegments as number), 6) + extra, 1, p.openEnded as boolean, Math.PI / 2);
    case 'SphereGeometry': return new THREE.SphereGeometry(p.radius as number, clamp(Math.round((p.widthSegments as number) / 2), 5, 8) + extra, clamp(Math.round((p.heightSegments as number) * 0.4), 3, 5), p.phiStart as number, p.phiLength as number, p.thetaStart as number, p.thetaLength as number);
    case 'TorusGeometry': return new THREE.TorusGeometry(p.radius as number, p.tube as number, 4, clamp(Math.round((p.tubularSegments as number) / 2), 6, 8), p.arc as number);
    case 'BoxGeometry': return geo.clone();
    default: return null;
  }
}

// Color por cara: variación de valor ±6 % y más oscuro cerca del piso. Devuelve geometría sin índice con atributo `color` gris
function pintarCaras(geo: THREE.BufferGeometry, y0: number): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pos = g.getAttribute('position') as THREE.BufferAttribute, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 3) {
    const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3, cy = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3, cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
    const alt = clamp(y0 + cy, 0, 1.2), k = (0.9 + 0.1 * Math.min(1, alt / 0.9)) * (0.94 + 0.12 * hash(cx, cy, cz));
    for (let j = 0; j < 3; j++) col[(i + j) * 3] = col[(i + j) * 3 + 1] = col[(i + j) * 3 + 2] = k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// Acumulador de triángulos (posición + color): sirve para fundir varias mallas en una
class Acum {
  p: number[] = []; c: number[] = [];
  private v = new THREE.Vector3();
  // `m`: transformación de la malla al marco del grupo; `tinte`: color del material, que se hornea en los vértices
  add(geo: THREE.BufferGeometry, m?: THREE.Matrix4, tinte?: THREE.Color) {
    const pos = geo.getAttribute('position') as THREE.BufferAttribute, col = geo.getAttribute('color') as THREE.BufferAttribute | undefined;
    for (let i = 0; i < pos.count; i++) {
      this.v.fromBufferAttribute(pos, i);
      if (m) this.v.applyMatrix4(m);
      this.p.push(this.v.x, this.v.y, this.v.z);
      const k = col ? col.getX(i) : 1, kg = col ? col.getY(i) : 1, kb = col ? col.getZ(i) : 1;
      this.c.push(k * (tinte ? tinte.r : 1), kg * (tinte ? tinte.g : 1), kb * (tinte ? tinte.b : 1));
    }
  }
  geometria(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    return g;
  }
}

const matFacetas = () => new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, flatShading: true });

// Todo el cuerpo de un modelo pasa a facetas y se funde. Piezas: UNA malla con los colores horneados (+ las sub-partes marcadas, sueltas);
// héroe: una malla por material (el material claro es el que se enciende con los avisos, no se puede tocar su color)
export function facetar(g: THREE.Group, id: ModeloId, body: MatEm[]) {
  const hero = id === 'alfil' || id === 'caballo';
  const lista: THREE.Mesh[] = [];
  g.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && m.material instanceof THREE.MeshLambertMaterial) lista.push(m); });
  // 1) caras de color plano y baja resolución en cada malla
  for (const m of lista) {
    const viejo = m.geometry, nuevo = bajar(viejo, hero);
    m.geometry = pintarCaras(nuevo ?? viejo, m.position.y);
    if (nuevo && nuevo !== m.geometry) nuevo.dispose();
    if (m.geometry !== viejo) viejo.dispose();
    const mt = m.material as THREE.MeshLambertMaterial;
    if (!mt.vertexColors) mt.vertexColors = true, mt.flatShading = true, mt.needsUpdate = true;
    m.castShadow = false;
  }
  // 2) fundir lo que cuelga directo del grupo y no es una sub-parte animada
  const sueltas = lista.filter(m => m.parent === g && !m.userData.rol);
  const det = detalles(id);
  if (hero) {
    const porMat = new Map<THREE.Material, THREE.Mesh[]>();
    for (const m of sueltas) { const a = porMat.get(m.material as THREE.Material) ?? []; a.push(m); porMat.set(m.material as THREE.Material, a); }
    let mayor: THREE.Mesh | null = null, vol = 0;
    porMat.forEach((ms, mt) => {
      const ac = new Acum();
      for (const m of ms) { m.updateMatrix(); ac.add(m.geometry, m.matrix); g.remove(m); m.geometry.dispose(); }
      // Los detalles oscuros (ojos, cinto) van a la malla del material más oscuro
      if (det && ms.length && (mt as THREE.MeshLambertMaterial).color.r < 0.2) ac.add(det);
      const nueva = new THREE.Mesh(ac.geometria(), mt);
      nueva.receiveShadow = true;
      g.add(nueva);
      const bb = nueva.geometry.boundingSphere!.radius;
      if (bb > vol) vol = bb, mayor = nueva;
    });
    if (mayor) (mayor as THREE.Mesh).castShadow = true; // una sola malla proyecta sombra
    return;
  }
  const ac = new Acum();
  for (const m of sueltas) { m.updateMatrix(); ac.add(m.geometry, m.matrix, (m.material as THREE.MeshLambertMaterial).color); g.remove(m); m.geometry.dispose(); }
  if (det) ac.add(det);
  if (ac.p.length) {
    const mm = matFacetas();
    body.push(mm as unknown as MatEm);
    const nueva = new THREE.Mesh(ac.geometria(), mm);
    nueva.castShadow = nueva.receiveShadow = true;
    g.add(nueva);
  }
  // 3) detalles dentro de sub-partes animadas (se mueven con ellas)
  anadirEnPartes(g, id, body);
}

// ---- Detalles propios de cada pieza ----
const OSC: RGB = hsl(192, 0.3, 0.05), CLARO: RGB = hsl(176, 0.3, 0.82), MED: RGB = hsl(188, 0.14, 0.52), HIERRO: RGB = hsl(200, 0.1, 0.34);
const U: RGB = [1, 1, 1]; // los detalles del héroe: grises, los tiñe el material (oscuro) al dibujar

// Visera/ojos mirando a +x: una banda oscura en la cabeza (centro x, y, ancho z)
const visera = (f: Fusion, x: number, y: number, z: number, col = OSC) => f.caja(x, y - 0.025, 0, 0.05, 0.05, z, col, 1, 0b11111);
const ojos = (f: Fusion, x: number, y: number, dz: number, col: RGB) => { for (const s of [-1, 1]) f.caja(x, y - 0.025, s * dz, 0.045, 0.05, 0.05, col, 1); };

function detalles(id: ModeloId): THREE.BufferGeometry | null {
  const f = new Fusion(0.04, 5 + id.length * 7);
  switch (id) {
    case 'alfil': visera(f, 0.215, 1.2, 0.26, U), f.prisma(0, 0.62, 0, 0.345, 0.07, 8, U, 1); break;
    case 'caballo': ojos(f, 0.4, 1.36, 0.175, U), f.prisma(0, 0.06, 0, 0.45, 0.07, 9, U, 1); break;
    case 'peon': visera(f, 0.205, 1.02, 0.2), f.prisma(0, 0.5, 0, 0.32, 0.05, 6, MED); break;
    case 'colgada': visera(f, 0.205, 1.02, 0.2), f.prisma(0, 0.76, 0, 0.3, 0.05, 6, OSC); break;
    case 'sabueso': ojos(f, 0.755, 0.62, 0.1, OSC), f.caja(0.78, 0.46, 0, 0.06, 0.07, 0.1, OSC), f.caja(-0.62, 0.38, 0, 0.3, 0.06, 0.07, MED); break;
    case 'morterista': f.prisma(0, 0.6, 0, 0.5, 0.07, 7, HIERRO), f.prisma(0, 0, 0, 0.55, 0.06, 7, OSC); break;
    case 'brote': ojos(f, 0.265, 0.32, 0.09, OSC); break;
    case 'flor': f.prisma(0, 1.2, 0, 0.17, 0.09, 6, CLARO, 1.1), f.prisma(0, 0, 0, 0.36, 0.06, 6, OSC); break;
    case 'caparazon': f.prisma(0, 0.26, 0, 0.6, 0.06, 8, MED), f.prisma(0, 0, 0, 0.62, 0.06, 8, OSC); break;
    case 'tirador': visera(f, 0.205, 1.08, 0.3), f.caja(0, 1.3, 0, 0.46, 0.09, 0.46, MED, 1.2); break;
    case 'erizo': ojos(f, 0.43, 0.3, 0.14, OSC); break;
    case 'verdugo': ojos(f, 0.21, 1.46, 0.09, CLARO), f.prisma(0, 0.62, 0, 0.53, 0.09, 8, OSC); break;
    case 'enjambre': f.caja(-0.2, 0.52, 0, 0.18, 0.05, 0.05, OSC); break;
    case 'fintero': visera(f, 0.175, 1.26, 0.2), f.prisma(0, 0.6, 0, 0.27, 0.06, 6, OSC); break;
    case 'ancla': for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.prisma(sx * 0.36, 0.75, sz * 0.36, 0.07, 0.05, 5, CLARO, 1.2); break;
    case 'escudero': visera(f, 0.185, 1.16, 0.18), f.prisma(0, 0.62, 0, 0.33, 0.06, 6, MED); break;
    case 'brasero': for (const sz of [-1, 1]) f.caja(0.0, 0.5, sz * 0.46, 0.14, 0.05, 0.08, OSC); break;
    case 'tambor': visera(f, 0.185, 1.15, 0.2), f.prisma(0, 0.55, 0, 0.36, 0.05, 6, MED); break;
    case 'carcelero': ojos(f, 0.185, 1.4, 0.08, CLARO), f.prisma(0, 0.95, 0, 0.28, 0.06, 6, OSC); break;
    case 'dama': visera(f, 0.265, 2.35, 0.3), f.prisma(0, 1.95, 0, 0.35, 0.07, 8, CLARO, 1.2), f.prisma(0, 0.02, 0, 0.99, 0.06, 8, OSC); break;
    default: return null;
  }
  return f.tris ? f.build() : null;
}

// Lo que se pega a sub-partes marcadas (dentro de su grupo): la cruz del escudo y los ojos del fatuo
function anadirEnPartes(g: THREE.Group, id: ModeloId, body: MatEm[]) {
  const en = (rol: string, f: Fusion) => {
    let nodo: THREE.Object3D | undefined;
    g.traverse(o => { if (!nodo && o.userData.rol === rol) nodo = o; });
    if (!nodo) return;
    const mm = matFacetas();
    body.push(mm as unknown as MatEm);
    const m = new THREE.Mesh(f.build(), mm);
    m.castShadow = false, m.receiveShadow = true;
    nodo.add(m);
  };
  if (id === 'escudero') { // cruz de clínica sobre el escudo (el escudo está centrado en su origen y mira a +x)
    const f = new Fusion(0.03, 77);
    f.caja(0.058, -0.3, 0, 0.03, 0.6, 0.14, CLARO), f.caja(0.058, -0.04, 0, 0.03, 0.14, 0.52, CLARO);
    en('escudo', f);
  } else if (id === 'fatuo') { // ojitos oscuros en la llama
    const f = new Fusion(0.02, 78);
    for (const s of [-1, 1]) f.caja(0.25, 0.74, s * 0.09, 0.05, 0.07, 0.05, OSC);
    en('llama', f);
  }
}
