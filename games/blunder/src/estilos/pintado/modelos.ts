// Hook modelo() del estilo «pintado»: a cada pieza (y al héroe) ya armada por render.ts le cambia las geometrías por formas
// REDONDEADAS y «pufosas» (cajas con bisel, cilindros y conos de tapa redonda), le hornea la oclusión ambiental en el color de
// vértice, le pinta ojos de cuento fundidos en la misma malla (cero llamadas de dibujo extra) y, al héroe y a la Dama, un contorno
// de casco invertido. NO se toca ningún nodo: solo `mesh.geometry` y hijos nuevos, así las marcas userData.rol y la pose de
// anticipación (anim.ts) siguen funcionando igual.
import * as THREE from 'three';
import type { MatEm, ModeloId } from '../tipos.ts';
import { Malla, bloque, type FnColor } from './malla.ts';
import { smooth } from './util.ts';
import { matContorno } from './mat.ts';

const I4 = new THREE.Matrix4();

// Cilindro o cono de tapas redondas (un LatheGeometry con el perfil dibujado a mano): da el aspecto «de masa» y las normales suaves
function torneado(rt: number, rb: number, h: number, seg: number, r: number): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [new THREE.Vector2(0, -h / 2)];
  const R = Math.min(r, Math.max(rb, 0.01) * 0.85, h * 0.45), RT = rt < 0.02 ? 0 : Math.min(r, rt * 0.85, h * 0.45);
  const N = 3;
  for (let i = 0; i <= N; i++) { const a = i / N * Math.PI / 2; pts.push(new THREE.Vector2(rb - R + Math.sin(a) * R, -h / 2 + R - Math.cos(a) * R)); }
  if (RT > 0) {
    for (let i = 0; i <= N; i++) { const a = i / N * Math.PI / 2; pts.push(new THREE.Vector2(rt - RT + Math.cos(a) * RT, h / 2 - RT + Math.sin(a) * RT)); }
    pts.push(new THREE.Vector2(0, h / 2));
  } else { // cono: la punta queda roma (un cuarto de milímetro de pintura)
    pts.push(new THREE.Vector2(Math.max(rb * 0.1, 0.012), h / 2 - h * 0.04), new THREE.Vector2(0, h / 2));
  }
  return new THREE.LatheGeometry(pts, seg);
}

// Oclusión horneada: más oscura abajo (cerca del suelo) y en las caras que miran hacia abajo, con un corrimiento frío
const aoDe = (m: THREE.Mesh): FnColor => (_x, y, _z, _nx, ny) => {
  const hy = m.position.y + y * m.scale.y;
  const a = (0.62 + 0.38 * smooth(0, 0.95, hy)) * (0.86 + 0.14 * smooth(-1, 0.6, ny));
  return [a * 0.97, a * 0.985, Math.min(1, a * 1.04)];
};

// Ojos de cuento: [x, y, z, radio] en el espacio del grupo; +x mira adelante; dos ojos espejados en z (el z se da positivo)
const OJOS: Partial<Record<ModeloId, [number, number, number, number]>> = {
  peon: [0.185, 1.03, 0.085, 0.052], colgada: [0.185, 1.03, 0.085, 0.052], sabueso: [0.745, 0.61, 0.095, 0.05], brote: [0.255, 0.31, 0.105, 0.058],
  flor: [0.25, 1.0, 0.09, 0.052], tirador: [0.205, 1.14, 0.1, 0.048], fatuo: [0.225, 0.8, 0.09, 0.052], enjambre: [0.245, 0.645, 0.052, 0.032],
  fintero: [0.172, 1.285, 0.072, 0.045], ancla: [0.48, 0.52, 0.2, 0.062], escudero: [0.17, 1.15, 0.085, 0.048], brasero: [0.335, 0.4, 0.105, 0.062],
  tambor: [0.17, 1.17, 0.085, 0.05], carcelero: [0.17, 1.455, 0.085, 0.05], dama: [0.265, 2.385, 0.115, 0.064],
  alfil: [0.205, 1.215, 0.1, 0.052], caballo: [0.43, 1.37, 0.15, 0.046],
};
const CONTORNO = new Set<ModeloId>(['alfil', 'caballo', 'dama']);

// Funde en `m` (en el espacio local del mesh `mesh`) los dos ojos: una judía oscura y un destello claro
function ojos(m: Malla, mesh: THREE.Mesh, g: THREE.Object3D, o: [number, number, number, number]) {
  g.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(mesh.matrixWorld).invert();
  const esfera = new THREE.SphereGeometry(1, 8, 6);
  const mt = mesh.material as THREE.MeshToonMaterial, c = mt.color;
  const brillo: [number, number, number] = [Math.min(6, 0.95 / Math.max(c.r, 0.04)), Math.min(6, 0.95 / Math.max(c.g, 0.04)), Math.min(6, 0.9 / Math.max(c.b, 0.04))];
  const [ex, ey, ez] = o, r = o[3] * 1.3;
  for (const s of [-1, 1]) {
    const T = new THREE.Matrix4().compose(new THREE.Vector3(ex, ey, s * ez), new THREE.Quaternion(), new THREE.Vector3(r * 0.62, r * 1.12, r * 0.92));
    m.geo(esfera, new THREE.Matrix4().multiplyMatrices(inv, T), () => [0.035, 0.035, 0.07]);
    const H = new THREE.Matrix4().compose(new THREE.Vector3(ex + r * 0.42, ey + r * 0.45, s * ez - s * r * 0.18), new THREE.Quaternion(), new THREE.Vector3(r * 0.24, r * 0.3, r * 0.3));
    m.geo(esfera, new THREE.Matrix4().multiplyMatrices(inv, H), () => brillo);
  }
  esfera.dispose();
}

export function pintarModelo(id: ModeloId, g: THREE.Group, _body: MatEm[]) {
  g.updateMatrixWorld(true);
  const lista: THREE.Mesh[] = [];
  g.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && m.material && !(m.material as THREE.Material).type.includes('Basic') && !m.userData.pintado) lista.push(m); });
  const ojo = OJOS[id];
  // la malla que lleva los ojos: la más cercana al punto del ojo
  let cabeza: THREE.Mesh | null = null;
  if (ojo) {
    const p = new THREE.Vector3(ojo[0], ojo[1], 0), q = new THREE.Vector3();
    let dm = 1e9;
    for (const m of lista) { q.setFromMatrixPosition(m.matrixWorld); const d = q.distanceTo(p); if (d < dm) dm = d, cabeza = m; }
  }
  for (const mesh of lista) {
    const old = mesh.geometry, ty = old.type, P = (old as unknown as { parameters: Record<string, number> }).parameters || {};
    let nuevo: THREE.BufferGeometry | null = null;
    if (ty === 'CylinderGeometry' && !P.openEnded) nuevo = torneado(P.radiusTop, P.radiusBottom, P.height, 16, Math.max(P.radiusTop, P.radiusBottom) * 0.5);
    else if (ty === 'ConeGeometry') nuevo = torneado(0, P.radius, P.height, Math.max(8, P.radialSegments), P.radius * 0.5);
    const M = new Malla(), ao = aoDe(mesh);
    if (ty === 'BoxGeometry') {
      const w = P.width, h = P.height, d = P.depth;
      bloque(M, { x: 0, y: 0, z: 0, w, h, d, r: Math.min(w, h, d) * 0.34, k: 1, color: (x, y, z, nx, ny, nz) => ao(x, y, z, nx, ny, nz) });
    } else M.geo(nuevo ?? old, I4, ao);
    if (mesh === cabeza && ojo) ojos(M, mesh, g, ojo);
    mesh.geometry = M.geometria(), mesh.userData.pintado = true;
    old.dispose(), nuevo?.dispose();
    mesh.castShadow = true, mesh.receiveShadow = true;
  }
  if (CONTORNO.has(id)) for (const mesh of lista) {
    if (mesh.userData.contorno) continue;
    const h = new THREE.Mesh(mesh.geometry, matContorno());
    h.userData.contorno = true, h.castShadow = h.receiveShadow = false;
    mesh.add(h);
  }
}
