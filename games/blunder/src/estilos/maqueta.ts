// Estilo «maqueta» — SANATORIO LOW-POLY. Un diorama de facetas lisas flotando en el vacío negro: losas teal apagadas en damero con
// cruces pintadas, luz fría de borde que entra por el lado de los ventanales, un solo acento cálido (el héroe, ámbar) y un charco
// de sangre carmesí apagado. Referencia: refs/ref-1-sanatorio-maqueta.jpg. Es el estilo BARATO: sin post-proceso, 3 luces (ninguna
// puntual, una sola con sombra PCF suave), sala fundida en 4 mallas y piezas de pocas facetas.
//   PIEDRA  losas hsl(188 28% 17%) y muros teal; LUZ  sol frío del oeste-sudoeste + borde cian desde el este + ventanales;
//   ACENTO  héroe ámbar #f0a830; SEÑAL  la de siempre (render.ts), sobre un piso 3-4 veces más oscuro y de poco croma.
import * as THREE from 'three';
import { W, H } from '../sim/arena.ts';
import type { Estilo, MatEm, Rol } from './tipos.ts';
import { salaMaqueta, PAL } from './maqueta/sala.ts';
import { facetar } from './maqueta/modelos.ts';
import { CSS_MAQUETA } from './maqueta/css.ts';

// De los colores grises de render.ts a la paleta de la maqueta: poco croma, tono frío, valores medios (las piezas se separan del
// piso oscuro por valor y por la luz de borde; los avisos BLANCO/ROJO se leen sobre ellas porque no son blancas ni claras)
function remapPieza(c: THREE.Color): THREE.Color {
  const o = { h: 0, s: 0, l: 0 };
  c.getHSL(o, THREE.SRGBColorSpace);
  let dh = ((215 / 360 - o.h + 1.5) % 1) - 0.5; // camino corto hacia el azul frío
  if (o.s < 0.04) dh = 0;
  const h = (o.h + dh * 0.6 + 1) % 1, s = Math.min(0.24, o.s * 0.6 + 0.04), l = 0.46 + o.l * 0.42;
  return new THREE.Color().setHSL(h, s, l, THREE.SRGBColorSpace);
}

function mat(color: number, rol: Rol): MatEm {
  let c = new THREE.Color(color);
  if (rol === 'heroe') { // el único acento cálido: ámbar; lo oscuro del héroe, tinta
    const o = { h: 0, s: 0, l: 0 };
    c.getHSL(o, THREE.SRGBColorSpace);
    c = o.l > 0.5 ? new THREE.Color('#f39a22') : new THREE.Color('#1c272c');
  } else if (rol !== 'oro') c = remapPieza(c);
  const m = new THREE.MeshLambertMaterial({ color: c });
  if (rol === 'heroe') { // el acento cálido no se apaga bajo la luz fría: un brillo propio ámbar (se suma al emissive de los avisos)
    m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.2, 0.1, 0.012);'); };
    m.customProgramCacheKey = () => 'maqueta-heroe';
  }
  return m as unknown as MatEm;
}

// Viñeta: un solo cuadrado a pantalla completa con una textura chica (radial, negro translúcido en las esquinas). Una llamada y dos triángulos.
let vig: { scene: THREE.Scene, cam: THREE.OrthographicCamera } | null = null;
// Modo barato del teléfono (alto < 520 px o ancho < 600 px, como body.compact): sombra de 512 y sin viñeta
let movil = false;
function crearVineta() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const x = cv.getContext('2d')!, g = x.createRadialGradient(32, 32, 14, 32, 32, 46);
  g.addColorStop(0, 'rgba(0,4,6,0)'), g.addColorStop(0.55, 'rgba(0,4,6,0.12)'), g.addColorStop(1, 'rgba(0,4,6,0.6)');
  x.fillStyle = g, x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false }));
  q.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(q);
  vig = { scene, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
}

export const MAQUETA: Estilo = {
  id: 'maqueta',
  nombre: 'MAQUETA',
  pitch: 'Sanatorio low-poly: diorama de facetas lisas en el vacío, losas teal con cruces, luz fría de borde y un solo acento cálido.',
  fondo: PAL.vacio,
  mat,
  sala: v => salaMaqueta(v),
  luces(v) {
    movil = innerHeight < 520 || innerWidth < 600;
    if (movil) v.sun.shadow.mapSize.set(512, 512);
    // Sol frío desde el oeste-sudoeste (la única luz con sombra, PCF suave): tapas claras, caras que miran al sur medias
    v.sun.color.set('#eaf5f3'), v.sun.intensity = 2.4;
    v.sun.position.set(W / 2 - 6, 20, H / 2 + 9), v.sun.target.position.set(W / 2, 0, H / 2);
    v.sun.shadow.bias = -0.0005, v.sun.shadow.normalBias = 0.03, v.sun.shadow.radius = 3;
    // Luz de borde: cian rasante desde el este, sin sombra; pega a las caras que miran al este (y al muro oeste)
    const borde = new THREE.DirectionalLight('#8fdde6', 1.25);
    borde.position.set(W / 2 + 14, 6, H / 2 - 3), borde.target.position.set(W / 2, 0, H / 2);
    v.scene.add(borde, borde.target);
    v.scene.add(new THREE.HemisphereLight('#bcd9dc', '#0b161a', 1.0));
  },
  modelo(_v, id, g, body) { facetar(g, id, body); },
  listo() { crearVineta(); },
  // Sin post-proceso: la escena y encima la viñeta (si el contexto no la tiene todavía, solo la escena)
  dibujar(v) {
    const r = v.renderer;
    r.render(v.scene, v.cam);
    if (!vig || movil) return;
    const ac = r.autoClear;
    r.autoClear = false, r.render(vig.scene, vig.cam), r.autoClear = ac;
  },
  css: CSS_MAQUETA,
};
export default MAQUETA;
