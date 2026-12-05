// Detalles de pieza del Templo pixel (hook modelo): ojos de brasa pálida (rasgos de 1–2 píxeles internos que dan cara a las
// siluetas) y, en el héroe, el visor oscuro. TODO se cuelga DENTRO del grupo de la pieza (o de su sub-parte con marca, si la cabeza
// es esa parte): así se mueve con la pose de anticipación sin que este archivo anime nada. No cambia tamaño, silueta ni hitbox.
import * as THREE from 'three';
import type { View } from '../../render.ts';
import type { ModeloId } from '../tipos.ts';

// Dónde van los ojos de cada pieza (la pieza mira a +x): [x, y, separación en z, lado del ojo, ancho de la mirada]
// y, si el ojo va dentro de una sub-parte con marca, el rol de esa parte (para que se mueva con ella)
const OJOS: Partial<Record<ModeloId, { x: number, y: number, sep: number, s?: number, rol?: string }>> = {
  peon: { x: 0.19, y: 1.04, sep: 0.09 },
  colgada: { x: 0.19, y: 1.04, sep: 0.09 },
  sabueso: { x: 0.745, y: 0.62, sep: 0.09 },
  morterista: { x: 0.47, y: 0.52, sep: 0.15 },
  brote: { x: 0.26, y: 0.32, sep: 0.1 },
  flor: { x: 0.21, y: 0.98, sep: 0.07 },
  caparazon: { x: 0.57, y: 0.27, sep: 0.2 },
  tirador: { x: 0.21, y: 1.12, sep: 0.09 },
  erizo: { x: 0.45, y: 0.3, sep: 0.13 },
  fatuo: { x: 0.2, y: 0.78, sep: 0.09, rol: 'llama' },
  verdugo: { x: 0.2, y: 1.42, sep: 0.1, s: 1.3 },
  enjambre: { x: 0.24, y: 0.62, sep: 0.05, s: 0.7 },
  fintero: { x: 0.17, y: 1.29, sep: 0.07 },
  ancla: { x: 0.485, y: 0.5, sep: 0.22, s: 1.3 },
  escudero: { x: 0.18, y: 1.19, sep: 0.08 },
  tambor: { x: 0.18, y: 1.18, sep: 0.08 },
  carcelero: { x: 0.18, y: 1.45, sep: 0.07 },
  dama: { x: 0.27, y: 2.39, sep: 0.11, s: 1.5 },
};
const OJO_C = 0xfff0b0;   // brasa pálida: ni el DORADO ni el NARANJA de los avisos

export function modelo(_v: View, id: ModeloId, g: THREE.Group, _body: unknown[]) {
  if (id === 'alfil' || id === 'caballo') {
    // El héroe: visor/ojos oscuros sobre el marfil (se lee como una cara aun a 1 píxel de ancho)
    const o = id === 'alfil' ? { x: 0.215, y: 1.22, sep: 0.095, s: 1 } : { x: 0.5, y: 1.36, sep: 0.13, s: 1 };
    const m = new THREE.MeshBasicMaterial({ color: 0x1a1530 });
    const geo = new THREE.BoxGeometry(0.07 * o.s, 0.09 * o.s, 0.06);
    for (const z of [-o.sep, o.sep]) { const e = new THREE.Mesh(geo, m); e.position.set(o.x, o.y, z); g.add(e); }
    return;
  }
  const o = OJOS[id];
  if (!o) return;
  const s = o.s ?? 1;
  const geo = new THREE.BoxGeometry(0.06 * s, 0.075 * s, 0.07 * s);
  const m = new THREE.MeshBasicMaterial({ color: OJO_C });
  let padre: THREE.Object3D = g;
  if (o.rol) g.traverse(n => { if (n.userData.rol === o.rol) padre = n; });
  for (const z of [-o.sep, o.sep]) { const e = new THREE.Mesh(geo, m); e.position.set(o.x, o.y, z); padre.add(e); }
}
