// Render de la prueba en gris (F1–F2): Three.js con cámara ortográfica isométrica fija, primitivas grises, la sala como
// maqueta flotando en negro y los avisos pintados en el piso con el idioma del juego (BLANCO se para, ROJO se esquiva).
// Las dos clases (el Alfil y el Caballo, que salta en arco y marca su presa) y las contras (el Erizo con sus púas
// adelante, el Fuego Fatuo que flota y el Ancla con su campo en el piso). F3: el nivel 1 (Escudero con su escudo,
// Brasero y su fuego en el piso, Tambor y el anillo del redoble, Carcelero MORADO), los élites (aro dorado, más
// grandes; el Vínculo, unido a su pareja) y la Dama (la línea ROJA de la embestida, el agarre MORADO, el enroque).
// Solo dibuja: lee el estado de la sim y sus eventos. El pipeline de 3D pixelado de GRISÚ llega en F5.
import * as THREE from 'three';
import { W, H, PILLARS } from './sim/arena.ts';
import { A, type State, type Foe, type Kind, type Ev } from './sim/state.ts';
import type { Cfg } from './sim/params.ts';
import { KINDS, windF, isRed, isPurple } from './sim/foes.ts';
import { DAMA } from './sim/boss.ts';
import { COMBO, takeTarget, jaqueReady } from './sim/hero.ts';
import { ZCB, heroHeight, frenzied } from './sim/caballo.ts';
import { grounded } from './sim/combat.ts';

const C = { white: 0xf4f1e8, red: 0xff3b30, gold: 0xf2c14e, calm: 0x7fd8ff, roto: 0xffd23f, mark: 0x9fb4ff, ink: 0x07070b, fz: 0xff8a3c, fatuo: 0xbfffd0, anchor: 0x6f8cff, feint: 0xd6c8ff, purple: 0xb06aff, fire: 0xff7a1c, drum: 0xffb14e };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const ang = (dx: number, dy: number) => Math.atan2(dy, dx);

// Geometrías planas en el piso (XZ). Un sector apunta a +x; mesh.rotation.y = −ángulo lo gira en el plano.
const flat = (g: THREE.BufferGeometry) => g.rotateX(-Math.PI / 2);
const G = {
  sector: (r: number, deg: number, r0 = 0.05) => flat(new THREE.RingGeometry(r0, r, 28, 1, -deg * Math.PI / 360, deg * Math.PI / 180)),
  disc: () => flat(new THREE.CircleGeometry(1, 48)),
  ring: (w = 0.08) => flat(new THREE.RingGeometry(1 - w, 1, 56)),
  rect: () => flat(new THREE.PlaneGeometry(1, 1)).translate(0.5, 0, 0),
  bar: () => flat(new THREE.PlaneGeometry(1, 0.16)),
  square: () => flat(new THREE.RingGeometry(0.85, 1, 4, 1, Math.PI / 4)),
};

// Pila de calcos del piso: cada cuadro se piden los que hacen falta y el resto se esconde
class Decals {
  items: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
  geos = new Map<string, THREE.BufferGeometry>();
  used = 0;
  root: THREE.Object3D;
  constructor(root: THREE.Object3D) { this.root = root; }
  begin() { this.used = 0; }
  add(key: string, make: () => THREE.BufferGeometry, x: number, y: number, rot: number, color: number, op: number, sx = 1, sz = sx, h = 0.02) {
    let geo = this.geos.get(key);
    if (!geo) this.geos.set(key, geo = make());
    let m = this.items[this.used];
    if (!m) {
      m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }));
      m.renderOrder = 2;
      this.items.push(m), this.root.add(m);
    }
    m.geometry = geo, m.visible = true;
    m.position.set(x, h + this.used * 0.0004, y), m.rotation.set(0, rot, 0), m.scale.set(sx, 1, sz);
    m.material.color.setHex(color), m.material.opacity = op;
    this.used++;
  }
  end() { for (let i = this.used; i < this.items.length; i++) this.items[i].visible = false; }
}

type Part = { x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, max: number, mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> };
type Wave = { x: number, y: number, r0: number, r1: number, t: number, life: number, color: number };
type FoeView = { g: THREE.Group, body: THREE.MeshStandardMaterial[], top?: THREE.Object3D, flash: number, born: number };

function mat(color: number) { return new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05 }); }
function mesh(geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z), o.castShadow = true, o.receiveShadow = true;
  return o;
}
function crownMesh(): THREE.Group {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: C.gold, emissive: C.gold, emissiveIntensity: 0.5, metalness: 0.6, roughness: 0.3 });
  g.add(mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 12, 1, true), m));
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; g.add(mesh(new THREE.ConeGeometry(0.06, 0.16, 4), m, Math.cos(a) * 0.2, 0.12, Math.sin(a) * 0.2)); }
  return g;
}

// Retirar un modelo libera sus geometrías y materiales (son de esa pieza, también los de la corona de la colgada)
function disposeModel(root: THREE.Object3D, g: THREE.Object3D) {
  root.remove(g);
  const geos = new Set<THREE.BufferGeometry>(), mats = new Set<THREE.Material>();
  g.traverse(o => {
    if (!(o instanceof THREE.Mesh)) return;
    geos.add(o.geometry);
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) mats.add(m);
  });
  geos.forEach(x => x.dispose()), mats.forEach(x => x.dispose());
}

// Un modelo por pieza (gris, reconocible por la silueta)
function foeModel(kind: Kind): FoeView {
  const g = new THREE.Group(), body: THREE.MeshStandardMaterial[] = [];
  const M = (c: number) => { const m = mat(c); body.push(m); return m; };
  let top: THREE.Object3D | undefined;
  switch (kind) {
    case 'peon': { const m = M(0x8d8478); g.add(mesh(new THREE.CylinderGeometry(0.26, 0.36, 0.8, 12), m, 0, 0.4), mesh(new THREE.SphereGeometry(0.22, 14, 10), m, 0, 1.0)); break; }
    case 'colgada': { const m = M(0xb39a5a); g.add(mesh(new THREE.CylinderGeometry(0.26, 0.36, 0.8, 12), m, 0, 0.4), mesh(new THREE.SphereGeometry(0.22, 14, 10), m, 0, 1.0)); const cr = crownMesh(); cr.position.y = 1.25; g.add(cr); top = cr; break; }
    case 'sabueso': { const m = M(0x6e5a4e); g.add(mesh(new THREE.BoxGeometry(1.0, 0.42, 0.42), m, 0, 0.36), mesh(new THREE.BoxGeometry(0.36, 0.3, 0.3), m, 0.58, 0.55), mesh(new THREE.ConeGeometry(0.07, 0.2, 4), m, 0.5, 0.78, 0.1), mesh(new THREE.ConeGeometry(0.07, 0.2, 4), m, 0.5, 0.78, -0.1)); break; }
    case 'morterista': { const m = M(0x5b6470); g.add(mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.7, 14), m, 0, 0.35)); const tube = mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.8, 10), M(0x3f4650), 0.12, 0.95); tube.rotation.z = -0.5; g.add(tube); top = tube; break; }
    case 'brote': { const m = M(0x6f8a5e); g.add(mesh(new THREE.SphereGeometry(0.3, 12, 10), m, 0, 0.25), mesh(new THREE.ConeGeometry(0.1, 0.35, 6), M(0x8fbf6a), 0, 0.6)); break; }
    case 'flor': { const m = M(0x8a5e7a); g.add(mesh(new THREE.CylinderGeometry(0.2, 0.35, 1.2, 10), m, 0, 0.6)); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, p = mesh(new THREE.BoxGeometry(0.7, 0.08, 0.3), M(0xb06a8e), Math.cos(a) * 0.4, 1.25, Math.sin(a) * 0.4); p.rotation.y = -a; g.add(p); } break; }
    case 'caparazon': { const m = M(0x57606b); g.add(mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.35, 16), m, 0, 0.18)); const dome = mesh(new THREE.SphereGeometry(0.62, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(0x4a525c), 0, 0.3); g.add(dome); top = dome; break; }
    case 'tirador': { const m = M(0x7a6d5b); g.add(mesh(new THREE.BoxGeometry(0.4, 1.3, 0.4), m, 0, 0.65), mesh(new THREE.BoxGeometry(0.15, 0.12, 0.9), M(0x5a4f42), 0.25, 1.0)); break; }
    case 'erizo': { // cúpula baja con las púas solo adelante (+x): por la espalda es liso
      const m = M(0x6b5f55), sp = M(0xcfc6b4);
      g.add(mesh(new THREE.SphereGeometry(0.5, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 0.05));
      for (let i = -2; i <= 2; i++) for (let j = 0; j < 2; j++) {
        const a = i * 0.32, h = 0.2 + j * 0.25, cone = mesh(new THREE.ConeGeometry(0.06, 0.42, 5), sp, Math.cos(a) * 0.42, h, Math.sin(a) * 0.42);
        cone.rotation.z = -Math.PI / 2 + 0.25 * j, cone.rotation.y = -a;
        g.add(cone);
      }
      break;
    }
    case 'fatuo': { // una llama que flota
      const m = M(0x9fd9b0);
      const core = mesh(new THREE.SphereGeometry(0.26, 14, 10), m, 0, 0.75);
      const tip = mesh(new THREE.ConeGeometry(0.18, 0.45, 10), m, -0.12, 1.05);
      tip.rotation.z = 0.5;
      const glow = new THREE.Group(); glow.add(core, tip);
      g.add(glow); top = glow;
      break;
    }
    case 'verdugo': { // grandote encapuchado con un hacha de hoja ancha (adelante, +x)
      const m = M(0x5a4a4a), hood = M(0x2e2626), ir = M(0x8f939a);
      g.add(mesh(new THREE.CylinderGeometry(0.42, 0.58, 1.3, 12), m, 0, 0.65));
      g.add(mesh(new THREE.ConeGeometry(0.34, 0.62, 10), hood, 0, 1.55));
      const haft = mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 6), M(0x4a3b2c), 0.48, 1.1, 0.25);
      haft.rotation.z = 0.35;
      const blade = mesh(new THREE.BoxGeometry(0.5, 0.42, 0.06), ir, 0.25, 1.78, 0.25);
      blade.rotation.z = 0.35;
      const axe = new THREE.Group(); axe.add(haft, blade);
      g.add(axe); top = axe;
      break;
    }
    case 'enjambre': { // un bicho chico de alas cortas (vienen de a muchos)
      const m = M(0x6b6450), w = M(0xb8b2a0);
      g.add(mesh(new THREE.SphereGeometry(0.17, 10, 8), m, 0, 0.55), mesh(new THREE.SphereGeometry(0.1, 8, 6), m, 0.16, 0.6));
      const wing = new THREE.Group();
      wing.add(mesh(new THREE.BoxGeometry(0.18, 0.02, 0.32), w, -0.02, 0.72, 0.16), mesh(new THREE.BoxGeometry(0.18, 0.02, 0.32), w, -0.02, 0.72, -0.16));
      g.add(wing); top = wing;
      break;
    }
    case 'fintero': { // flaco, con capa y un puñal adelante
      const m = M(0x6c6a7e), cape = M(0x3c3a4c);
      g.add(mesh(new THREE.CylinderGeometry(0.2, 0.32, 1.1, 10), m, 0, 0.55), mesh(new THREE.SphereGeometry(0.19, 12, 10), m, 0, 1.25));
      const cp = mesh(new THREE.BoxGeometry(0.08, 0.9, 0.62), cape, -0.24, 0.65);
      cp.rotation.z = -0.15;
      const knife = mesh(new THREE.BoxGeometry(0.45, 0.05, 0.08), M(0xc9cdd4), 0.42, 0.8, 0.18);
      g.add(cp, knife); top = knife;
      break;
    }
    case 'ancla': { // bloque pesado con el ancla clavada y la cadena
      const m = M(0x4c5563), ir = M(0x353b45);
      g.add(mesh(new THREE.BoxGeometry(0.95, 0.75, 0.95), m, 0, 0.38));
      g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.1, 8), ir, 0, 1.2));
      const arm = mesh(new THREE.TorusGeometry(0.32, 0.06, 6, 16, Math.PI), ir, 0, 0.95);
      arm.rotation.z = Math.PI;
      g.add(arm, mesh(new THREE.TorusGeometry(0.12, 0.04, 6, 12), ir, 0, 1.82));
      break;
    }
    // Nivel 1
    case 'escudero': { // un soldado con un escudo alto adelante (+x): de frente no le entra nada
      const m = M(0x7d7a70), sh = M(0x9aa0aa);
      g.add(mesh(new THREE.CylinderGeometry(0.26, 0.36, 1.0, 12), m, 0, 0.5), mesh(new THREE.SphereGeometry(0.2, 12, 10), m, 0, 1.16), mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 12), M(0x55524a), 0, 1.3));
      const shield = mesh(new THREE.BoxGeometry(0.1, 1.05, 0.95), sh, 0.42, 0.68);
      g.add(shield); top = shield;
      break;
    }
    case 'brasero': { // un caldero con brasas encima (brillan siempre)
      const m = M(0x5e4b40);
      g.add(mesh(new THREE.CylinderGeometry(0.3, 0.42, 0.7, 12), m, 0, 0.35), mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.3, 14, 1, true), M(0x3e322b), 0, 0.85));
      const coals = new THREE.Group(), cm = new THREE.MeshBasicMaterial({ color: C.fire });
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; coals.add(mesh(new THREE.DodecahedronGeometry(0.1), cm, Math.cos(a) * 0.18, 0.95, Math.sin(a) * 0.18)); }
      g.add(coals); top = coals;
      break;
    }
    case 'tambor': { // el tambor adelante y dos palos que suben y bajan
      const m = M(0x6a5e52), dr = M(0x8a6a4a);
      g.add(mesh(new THREE.CylinderGeometry(0.28, 0.38, 1.0, 12), m, 0, 0.5), mesh(new THREE.SphereGeometry(0.2, 12, 10), m, 0, 1.15));
      const drum = mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.36, 16), dr, 0.38, 0.7);
      drum.rotation.z = Math.PI / 2;
      const sticks = new THREE.Group(), sm = M(0xcfc6b4);
      sticks.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), sm, 0.38, 1.05, 0.15), mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), sm, 0.38, 1.05, -0.15));
      g.add(drum, sticks); top = sticks;
      break;
    }
    case 'carcelero': { // flaco y alto, con dos brazos largos adelante y la jaula colgando (MORADO: agarra)
      const m = M(0x5a5266), dk = M(0x3a3444);
      g.add(mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.3, 10), m, 0, 0.65), mesh(new THREE.SphereGeometry(0.2, 12, 10), dk, 0, 1.42));
      const arms = new THREE.Group();
      arms.add(mesh(new THREE.BoxGeometry(0.75, 0.08, 0.08), dk, 0.4, 1.0, 0.2), mesh(new THREE.BoxGeometry(0.75, 0.08, 0.08), dk, 0.4, 1.0, -0.2));
      const cage = mesh(new THREE.TorusGeometry(0.18, 0.03, 6, 12), M(0x8f939a), -0.3, 0.6);
      cage.rotation.y = Math.PI / 2;
      g.add(arms, cage); top = arms;
      break;
    }
    // El jefe
    case 'dama': { // la Dama de las Criptas: alta, falda ancha, corona de puntas
      const m = M(0x6e6a80), dk = M(0x45415a);
      g.add(mesh(new THREE.CylinderGeometry(0.42, 0.95, 1.7, 20), m, 0, 0.85), mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.5, 16), dk, 0, 1.9),
        mesh(new THREE.SphereGeometry(0.3, 16, 12), m, 0, 2.35), mesh(new THREE.TorusGeometry(0.62, 0.07, 8, 24), dk, 0, 1.0));
      const cr = crownMesh(); cr.scale.setScalar(1.7); cr.position.y = 2.62; g.add(cr);
      const arm = mesh(new THREE.BoxGeometry(1.2, 0.14, 0.14), dk, 0.55, 1.6, 0.3);
      g.add(arm); top = arm;
      break;
    }
  }
  return { g, body, top, flash: 0, born: 0 };
}

export class View {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  root = new THREE.Group();
  decals: Decals;
  viewH = 12; elev = 52; az = 45;
  target = new THREE.Vector3(W / 2, 0, H / 2);
  shake = 0;
  hero = new THREE.Group(); alfil = new THREE.Group(); caballo = new THREE.Group(); heroBody: THREE.MeshStandardMaterial; heroCrown: THREE.Group; ghosts: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
  pips: THREE.Mesh[] = [];
  foes = new Map<number, FoeView>();
  balls: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
  crown: THREE.Group;
  parts: Part[] = []; waves: Wave[] = [];
  trail: [number, number][] = [];
  sun: THREE.DirectionalLight;
  private ray = new THREE.Raycaster(); private v = new THREE.Vector3();

  constructor(canvas: HTMLCanvasElement, shadows: boolean) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(1.5, devicePixelRatio));
    this.renderer.shadowMap.enabled = shadows, this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene.background = new THREE.Color(C.ink);
    this.scene.add(this.root);
    this.decals = new Decals(this.root);
    this.scene.add(new THREE.HemisphereLight(0xbfd0ff, 0x1a1420, 1.1));
    const sun = this.sun = new THREE.DirectionalLight(0xffe2c0, 1.6);
    sun.position.set(W / 2 - 9, 20, H / 2 - 6), sun.target.position.set(W / 2, 0, H / 2);
    sun.castShadow = true, sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 60 });
    this.scene.add(sun, sun.target);
    for (const [x, z] of [[4, 0.5], [W - 4, 0.5], [0.5, H / 2]]) { const l = new THREE.PointLight(0xffa860, 6, 9, 1.6); l.position.set(x, 2.2, z); this.scene.add(l); }
    this.buildRoom();
    // El héroe: el Alfil (cuerpo claro, mitra en punta, nariz que marca a dónde mira) o el Caballo (la cabeza de la
    // pieza de ajedrez: cuello inclinado, hocico hacia adelante, orejas y crin oscura)
    const hm = this.heroBody = new THREE.MeshStandardMaterial({ color: 0xe8e2d0, roughness: 0.7 });
    this.alfil.add(mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.95, 16), hm, 0, 0.48), mesh(new THREE.SphereGeometry(0.24, 16, 12), hm, 0, 1.18),
      mesh(new THREE.ConeGeometry(0.2, 0.42, 14), hm, 0, 1.52), mesh(new THREE.BoxGeometry(0.2, 0.12, 0.14), mat(0x3a3440), 0.3, 0.95));
    {
      const dark = mat(0x3a3440), neck = mesh(new THREE.BoxGeometry(0.42, 0.85, 0.36), hm, 0.02, 0.9);
      neck.rotation.z = -0.35;
      const head = mesh(new THREE.BoxGeometry(0.62, 0.3, 0.32), hm, 0.28, 1.28);
      head.rotation.z = -0.25;
      const mane = mesh(new THREE.BoxGeometry(0.12, 0.8, 0.12), dark, -0.18, 1.05);
      mane.rotation.z = -0.35;
      this.caballo.add(mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.36, 18), hm, 0, 0.18), neck, head, mane,
        mesh(new THREE.ConeGeometry(0.07, 0.2, 6), hm, 0.08, 1.52, 0.1), mesh(new THREE.ConeGeometry(0.07, 0.2, 6), hm, 0.08, 1.52, -0.1),
        mesh(new THREE.BoxGeometry(0.08, 0.08, 0.36), dark, 0.42, 1.34));
    }
    this.hero.add(this.alfil, this.caballo);
    this.heroCrown = crownMesh(), this.heroCrown.position.y = 1.95, this.heroCrown.visible = false;
    this.hero.add(this.heroCrown);
    for (let k = 0; k < 6; k++) { const p = mesh(new THREE.OctahedronGeometry(0.09), new THREE.MeshBasicMaterial({ color: C.gold })); p.visible = false; this.pips.push(p); this.hero.add(p); }
    this.root.add(this.hero);
    for (let k = 0; k < 4; k++) {
      const g = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 1.4, 10), new THREE.MeshBasicMaterial({ color: C.calm, transparent: true, opacity: 0.3, depthWrite: false }));
      g.visible = false; this.ghosts.push(g); this.root.add(g);
    }
    this.crown = crownMesh(), this.crown.scale.setScalar(1.6), this.crown.visible = false;
    this.root.add(this.crown);
    this.resize();
  }

  private buildRoom() {
    // Piso de losas (dos tonos, 2 m) y la losa de abajo: la sala es una maqueta que flota
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const x = cv.getContext('2d')!;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#3d424e' : '#464c59'; x.fillRect(i * 128, j * 128, 128, 128); }
    x.strokeStyle = '#2b2e37', x.lineWidth = 4;
    for (let i = 0; i <= 2; i++) { x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128, 256); x.moveTo(0, i * 128); x.lineTo(256, i * 128); x.stroke(); }
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping, tex.repeat.set(W / 4, H / 4), tex.colorSpace = THREE.SRGBColorSpace, tex.anisotropy = 4;
    const floor = new THREE.Mesh(flat(new THREE.PlaneGeometry(W, H)), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
    floor.position.set(W / 2, 0, H / 2), floor.receiveShadow = true;
    this.root.add(floor);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(W + 1, 1.4, H + 1), mat(0x23232c));
    slab.position.set(W / 2, -0.71, H / 2);
    this.root.add(slab);
    const wm = mat(0x5a5f6c), lm = mat(0x4d5260);
    const wall = (x0: number, z0: number, x1: number, z1: number, h: number, m: THREE.Material) => {
      const o = mesh(new THREE.BoxGeometry(x1 - x0, h, z1 - z0), m, (x0 + x1) / 2, h / 2, (z0 + z1) / 2);
      this.root.add(o);
    };
    // Atrás (norte y oeste) altas; adelante (sur y este) bajas, cortadas para ver adentro
    wall(-0.5, -0.5, W + 0.5, 0, 2.4, wm), wall(-0.5, 0, 0, H + 0.5, 2.4, wm);
    wall(0, H, W + 0.5, H + 0.5, 0.35, lm), wall(W, 0, W + 0.5, H, 0.35, lm);
    for (const b of PILLARS) {
      wall(b.x0, b.y0, b.x1, b.y1, 2.6, mat(0x666b78));
      const cap = mesh(new THREE.BoxGeometry(b.x1 - b.x0 + 0.3, 0.25, b.y1 - b.y0 + 0.3), mat(0x777c8a), (b.x0 + b.x1) / 2, 2.72, (b.y0 + b.y1) / 2);
      this.root.add(cap);
    }
    // Antorchas (solo la llama; la luz es la PointLight)
    for (const [tx, tz] of [[4, 0.5], [W - 4, 0.5], [0.5, H / 2]]) {
      this.root.add(mesh(new THREE.BoxGeometry(0.12, 0.5, 0.12), mat(0x3a3036), tx, 1.8, tz));
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 8), new THREE.MeshBasicMaterial({ color: 0xffb35c }));
      fl.position.set(tx, 2.2, tz);
      this.root.add(fl);
    }
  }

  setShadows(on: boolean) { this.renderer.shadowMap.enabled = on; this.scene.traverse(o => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.needsUpdate = true; }); }

  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    const hh = this.viewH / 2, hw = hh * w / h;
    Object.assign(this.cam, { left: -hw, right: hw, top: hh, bottom: -hh });
    this.cam.updateProjectionMatrix();
  }

  // Joystick de pantalla (x a la derecha, y hacia arriba) → dirección en el plano de la sim
  stickToWorld(sx: number, sy: number): [number, number] {
    const e = this.cam.matrixWorld.elements;
    const rl = Math.hypot(e[0], e[2]) || 1, ul = Math.hypot(e[4], e[6]) || 1;
    return [(e[0] / rl) * sx + (e[4] / ul) * sy, (e[2] / rl) * sx + (e[6] / ul) * sy];
  }
  // Un punto de la pantalla → el piso (para apuntar con el ratón)
  groundAt(px: number, py: number): [number, number] | null {
    this.ray.setFromCamera(new THREE.Vector2(px / innerWidth * 2 - 1, -(py / innerHeight) * 2 + 1), this.cam);
    const o = this.ray.ray.origin, d = this.ray.ray.direction;
    if (Math.abs(d.y) < 1e-6) return null;
    const k = -o.y / d.y;
    return [o.x + d.x * k, o.z + d.z * k];
  }
  // Mundo (x, altura, y) → píxeles de la pantalla
  project(x: number, h: number, y: number): [number, number] {
    this.v.set(x, h, y).project(this.cam);
    return [(this.v.x + 1) / 2 * innerWidth, (1 - this.v.y) / 2 * innerHeight];
  }

  burst(x: number, y: number, n: number, color: number, speed = 5, up = 4, life = 0.5, size = 0.09) {
    for (let k = 0; k < n; k++) {
      let p = this.parts.find(q => q.life <= 0);
      if (!p) {
        if (this.parts.length > 260) return;
        const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color, transparent: true }));
        this.root.add(m);
        p = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, mesh: m };
        this.parts.push(p);
      }
      const a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random() * 0.8);
      Object.assign(p, { x, y, z: 0.6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: up * (0.5 + Math.random()), life: life * (0.6 + Math.random() * 0.6) });
      p.max = p.life;
      p.mesh.material.color.setHex(color), p.mesh.scale.setScalar(size * (0.6 + Math.random())), p.mesh.visible = true;
    }
  }
  wave(x: number, y: number, r0: number, r1: number, life: number, color: number) { this.waves.push({ x, y, r0, r1, t: 0, life, color }); }

  // Efectos que salen de los eventos de la sim
  onEvents(evs: Ev[]) {
    for (const e of evs) {
      const x = e.x as number, y = e.y as number;
      switch (e.k) {
        case 'hit': this.burst(x, y, e.armor ? 4 : 8, e.armor ? 0x9aa0aa : C.white, 5, 3, 0.35); { const f = this.foes.get(e.id as number); if (f) f.flash = 1; } break;
        case 'clang': this.burst(x, y, 5, 0xbfc6d0, 7, 2, 0.25, 0.06); break;
        case 'parry': this.burst(x, y, 18, C.calm, 9, 4, 0.5); this.wave(x, y, 0.4, 2.2, 0.35, C.calm); this.shake = Math.max(this.shake, 0.18); break;
        case 'block': this.burst(x, y, 8, 0xc8ccd4, 5, 2, 0.3); this.shake = Math.max(this.shake, 0.08); break;
        case 'hurt': this.burst(x, y, 14, C.red, 6, 4, 0.5); this.shake = Math.max(this.shake, 0.3); break;
        // El Alfil: la contra, el DESPEJE y el JAQUE
        case 'qte': this.wave(x, y, 1.6, 0.4, 0.3, C.calm); break;
        case 'counter': this.burst(x, y, 14, e.kind === 'contra' ? C.white : C.calm, 8, 4, 0.45); if (e.kind === 'desvio') this.wave(x, y, 0.3, 1.6, 0.3, C.calm); this.shake = Math.max(this.shake, 0.15); break;
        case 'diagCut': this.burst(x, y, 20, C.calm, 10, 5, 0.5); this.wave(x, y, 0.3, 1.8, 0.35, C.calm); this.shake = Math.max(this.shake, 0.2); break;
        case 'parryMiss': this.wave(x, y, 0.8, 0.3, 0.25, 0x8a8f99); break;
        case 'shoveStart': this.wave(x, y, 1.6, 0.4, 0.12, C.white); break;
        case 'shove': this.wave(x, y, 0.4, e.r as number, 0.3, C.white); this.burst(x, y, 16, 0xbfc6d0, 7, 2, 0.35, 0.08); this.shake = Math.max(this.shake, 0.12); break;
        case 'interrupt': this.burst(x, y, 12, C.gold, 7, 3, 0.4); this.wave(x, y, 0.3, 1.3, 0.3, C.gold); break;
        case 'fizz': this.burst(x, y, 6, C.white, 4, 2, 0.25, 0.06); break;
        case 'jaque': this.wave(x, y, 0.5, 5, 0.5, C.gold); this.shake = Math.max(this.shake, 0.2); break;
        case 'jaqueHit': this.burst(x, y, e.last ? 30 : 18, C.gold, 10, 6, 0.6); this.wave(x, y, 0.4, e.last ? 3.2 : 2, 0.35, C.gold); this.shake = Math.max(this.shake, e.last ? 0.4 : 0.22); break;
        case 'kill': this.burst(x, y, 16, 0x8d8478, 6, 5, 0.7, 0.14); break;
        case 'roto': this.wave(x, y, 0.3, 1.4, 0.4, C.roto); break;
        case 'takedown': this.burst(x, y, 24, C.gold, 10, 6, 0.6); this.wave(x, y, 0.4, 2.8, 0.4, C.gold); this.shake = Math.max(this.shake, 0.25); break;
        case 'boom': this.burst(x, y, 18, 0xff7a3c, 6, 6, 0.6, 0.12); this.wave(x, y, 0.3, (e.r as number) * 1.2, 0.35, C.red); this.shake = Math.max(this.shake, 0.15); break;
        case 'reflect': this.burst(x, y, 10, C.gold, 7, 3, 0.4); break;
        case 'bloom': this.burst(x, y, 20, 0xb06a8e, 4, 5, 0.8, 0.12); break;
        case 'harden': this.wave(x, y, 0.3, 1.6, 0.5, 0x9aa0aa); break;
        case 'calma': this.wave(x, y, 0.4, 3, 0.6, C.calm); break;
        case 'capture': this.burst(x, y, 30, C.gold, 9, 7, 0.9); this.wave(x, y, 0.5, 4, 0.6, C.gold); this.shake = Math.max(this.shake, 0.3); break;
        case 'promo': this.burst(x, y, 40, C.gold, 12, 8, 1); this.wave(x, y, 0.5, 7, 0.7, C.gold); this.shake = Math.max(this.shake, 0.4); break;
        case 'escape': case 'crownLost': this.wave(x, y, 0.4, 2, 0.5, 0x8a8f99); break;
        case 'dead': this.burst(x, y, 30, C.red, 6, 6, 1, 0.12); this.shake = 0.5; break;
        // El Caballo y las contras
        case 'jump': this.burst(x, y, 8, 0x8a8478, 3, 1.5, 0.35, 0.08); break;
        case 'land': if (e.void) this.wave(x, y, 0.3, 1.4, 0.35, 0x8a8f99); else { this.burst(x, y, 10, 0x8a8478, 5, 2, 0.4, 0.1); this.shake = Math.max(this.shake, 0.12); } break;
        case 'cut': this.burst(x, y, 22, C.gold, 10, 5, 0.6); this.wave(x, y, 0.4, 2.6, 0.4, C.gold); this.shake = Math.max(this.shake, 0.25); break;
        case 'thorns': this.burst(x, y, 12, 0xcfc6b4, 8, 3, 0.35, 0.06); this.wave(x, y, 0.3, 1.2, 0.25, C.red); break;
        case 'blink': this.wave(e.x0 as number, e.y0 as number, 0.2, 1.4, 0.4, C.fatuo); this.wave(x, y, 1.4, 0.2, 0.4, C.fatuo); this.burst(e.x0 as number, e.y0 as number, 10, C.fatuo, 3, 4, 0.5, 0.07); break;
        case 'slip': this.burst(x, y, 6, 0x9aa0aa, 4, 2, 0.3, 0.07); break;
        case 'grab': this.burst(x, y, 6, C.white, 3, 4, 0.3, 0.07); break;
        case 'grabMiss': this.burst(x, y, 4, 0x8a8478, 2, 1, 0.25, 0.06); break;
        case 'impact': this.burst(x, y, 20, C.gold, 9, 5, 0.5, 0.11); this.wave(x, y, 0.3, 2, 0.35, C.white); this.shake = Math.max(this.shake, 0.3); break;
        case 'slam': this.burst(x, y, 12, 0x9aa0aa, 6, 3, 0.4, 0.1); this.shake = Math.max(this.shake, 0.15); break;
        case 'rip': this.burst(x, y, 24, C.gold, 10, 6, 0.6); this.wave(x, y, 0.4, 2.8, 0.4, C.gold); this.shake = Math.max(this.shake, 0.25); break;
        case 'tear': this.burst(x, y, 14, 0x9aa0aa, 6, 4, 0.5, 0.1); this.wave(x, y, 0.3, 1.8, 0.35, C.anchor); break;
        case 'flip': this.wave(x, y, 0.3, 1.8, 0.35, C.white); this.burst(x, y, 10, 0xbfc6d0, 6, 5, 0.4, 0.08); break;
        case 'frenzy': this.burst(x, y, 30, C.fz, 10, 6, 0.7); this.wave(x, y, 0.4, 3.4, 0.45, C.fz); this.shake = Math.max(this.shake, 0.35); break;
        case 'swat': this.burst(x, y, 6, C.white, 5, 2, 0.25, 0.05); break;
        case 'anchored': this.wave(x, y, 0.3, 1.2, 0.3, C.anchor); break;
        // Las contras del Alfil
        case 'feint': this.wave(x, y, 0.3, 1.5, 0.3, C.feint); this.burst(x, y, 6, C.feint, 4, 2, 0.3, 0.06); break;
        case 'fooled': this.wave(x, y, 0.3, 1.2, 0.3, C.red); break;
        case 'chain': this.wave(x, y, 0.4, 2.2, 0.3, C.red); this.shake = Math.max(this.shake, 0.1); break;
        case 'swatted': this.burst(x, y, 6, C.white, 5, 2, 0.25, 0.05); break;
        // F3
        case 'shield': this.burst(x, y, 6, 0xbfc6d0, 6, 2, 0.25, 0.07); break;
        case 'grabbed': this.burst(x, y, 16, C.purple, 7, 4, 0.5); this.wave(x, y, 0.3, 1.6, 0.35, C.purple); this.shake = Math.max(this.shake, 0.3); break;
        case 'fire': this.burst(x, y, 12, C.fire, 5, 5, 0.5, 0.1); break;
        case 'burn': this.burst(x, y, 3, C.fire, 2, 4, 0.35, 0.07); break;
        case 'douse': this.wave(x, y, 0.3, 1.6, 0.4, 0x8a8f99); break;
        case 'drum': this.wave(x, y, 0.4, e.r as number, 0.5, C.drum); this.shake = Math.max(this.shake, 0.06); break;
        case 'elite': this.wave(x, y, 0.3, 1.8, 0.45, C.gold); break;
        case 'enroqueGot': this.burst(x, y, 26, C.gold, 9, 6, 0.8); this.wave(x, y, 0.4, 3, 0.5, C.gold); break;
        case 'castle': this.burst(x, y, 30, C.gold, 8, 7, 0.9); this.wave(x, y, 3, 0.4, 0.5, C.gold); this.shake = 0.3; break;
        case 'phase': this.wave(x, y, 0.5, 6, 0.6, C.white); this.burst(x, y, 24, 0xc8ccd4, 8, 6, 0.7); this.shake = Math.max(this.shake, 0.35); break;
        case 'slamDama': this.burst(x, y, 16, 0x9aa0aa, 7, 3, 0.45, 0.11); this.shake = Math.max(this.shake, 0.25); break;
        case 'resign': this.wave(x, y, 0.5, 9, 0.9, C.gold); this.burst(x, y, 40, C.gold, 12, 8, 1.1); this.shake = 0.45; break;
      }
    }
  }

  sync(s: State, c: Cfg, dt: number) {
    const t = s.t, p = s.hero;
    this.decals.begin();
    // Cámara que sigue al héroe con un poco de adelanto
    const tx = Math.max(3, Math.min(W - 3, p.x + p.vx * 0.15)), tz = Math.max(3, Math.min(H - 3, p.y + p.vy * 0.15));
    const k = 1 - Math.exp(-6 * dt);
    this.target.x = lerp(this.target.x, tx, k), this.target.z = lerp(this.target.z, tz, k);
    const el = this.elev * Math.PI / 180, az = this.az * Math.PI / 180, D = 40;
    this.shake *= Math.exp(-9 * dt);
    const sh = this.shake;
    this.cam.position.set(this.target.x + D * Math.cos(el) * Math.sin(az) + (Math.random() - 0.5) * sh, D * Math.sin(el), this.target.z + D * Math.cos(el) * Math.cos(az) + (Math.random() - 0.5) * sh);
    this.cam.lookAt(this.target);
    this.cam.updateMatrixWorld();

    // Héroe
    const e = t - p.actT, CB = p.cls === 'caballo', fz = CB && frenzied(s), hh = CB ? heroHeight(s, c) : 0;
    this.alfil.visible = !CB, this.caballo.visible = CB;
    this.hero.position.set(p.x, hh, p.y);
    this.hero.rotation.y = -ang(p.fx, p.fy);
    const inv = t < p.invT && p.act !== A.DIAG && p.act !== A.ULT && p.act !== A.QTE && p.act !== A.TAKE && p.act !== A.COUNTER && p.act !== A.JUMP && p.act !== A.ROAR;
    this.hero.visible = !(inv && Math.floor(t / 4) % 2 === 0) || s.over === 'dead';
    this.heroBody.emissive.setHex(p.act === A.COUNTER || p.act === A.TAKE || p.act === A.ULT ? C.gold : p.act === A.QTE || p.act === A.DIAG ? C.calm : p.act === A.HURT ? C.red : fz || p.act === A.ROAR ? C.fz : 0x000000);
    this.heroBody.emissiveIntensity = p.act === A.HURT ? 0.6 : fz ? 0.35 + 0.2 * Math.sin(t / 3) : 0.4;
    this.hero.scale.set(1, p.act === A.GUARD ? 0.92 : p.act === A.HOLD ? 0.94 : 1, 1);
    if (CB) {
      // La sombra en el piso mientras vuela y la marca de dónde cae
      if (hh > 0.02) this.decals.add('disc', () => G.disc(), p.x, p.y, 0, C.ink, 0.45, 0.45 - hh * 0.12, 0.45 - hh * 0.12);
      if (p.act === A.JUMP && hh > 0) this.decals.add('ring0.08', () => G.ring(0.08), p.jx, p.jy, 0, fz ? C.fz : C.calm, 0.8, 0.6, 0.6);
      // La presa del SALTO: dorada si avisa BLANCO (saltarle encima la corta), celeste si no
      const prey = p.prey >= 0 && t >= p.dodgeCd && (p.act === A.NONE || p.act === A.ATK) ? s.foes.find(f => f.id === p.prey) : undefined;
      if (prey) {
        const cut = prey.st === 'wind' && !isRed(prey) && prey.kind !== 'erizo';
        this.decals.add('ring0.12', () => G.ring(0.12), prey.x, prey.y, t / 15, cut ? C.gold : C.calm, cut ? 0.95 : 0.55, prey.r + 0.4, prey.r + 0.4);
      }
      // ZARPAZO: barrido de 160°; el cuarto rastrilla más lejos
      if (p.act === A.ATK) {
        const cb = ZCB[p.combo], last = p.combo === 3;
        if (e >= cb.st - 1 && e < cb.st + cb.ac + 3) {
          const fade = e < cb.st + cb.ac ? 0.85 : 0.85 * (1 - (e - cb.st - cb.ac) / 3);
          this.decals.add(`claw${p.combo}:${c.Z_REACH}`, () => G.sector(c.Z_REACH * (last ? 1.15 : 1), 160, 0.3), p.x, p.y, -ang(p.dx, p.dy) + (p.combo % 2 ? 0.15 : -0.15), last ? C.gold : C.white, fade, 1, 1, 0.3);
        }
      }
      if (p.act === A.GRAB && e < 10) this.decals.add(`grab:${c.GRAB_R}`, () => G.sector(c.GRAB_R, 70, 0.3), p.x, p.y, -ang(p.dx, p.dy), C.white, 0.5 * (1 - e / 10), 1, 1, 0.3);
    }
    if (s.over === 'dead') this.hero.rotation.z = Math.min(Math.PI / 2, (t - s.overT) / 20);
    else this.hero.rotation.z = 0;
    this.heroCrown.visible = p.carry, this.heroCrown.rotation.y += dt * 3;
    // La Calma llena (el JAQUE listo): cinco piezas doradas que giran
    const pips = !CB && jaqueReady(s) && p.act !== A.ULT ? 5 : 0;
    this.pips.forEach((m, i) => {
      m.visible = i < pips;
      const a = t / 30 + i / Math.max(1, pips) * Math.PI * 2;
      m.position.set(Math.cos(a) * 0.6, 1.4, Math.sin(a) * 0.6);
    });
    // Guardia: el arco delante (celeste con el tiempo lento); al soltarla, la ventana del parry es un anillo que se
    // cierra (360°); eligiendo la contra, un anillo quieto
    if (p.act === A.GUARD) this.decals.add('guard', () => G.sector(0.95, 150, 0.62), p.x, p.y, -ang(p.fx, p.fy), p.bt ? C.calm : C.white, p.bt ? 0.8 : 0.5);
    if (p.act === A.PARRY) {
      const r = 1.4 - 0.7 * Math.min(1, e / Math.max(1, c.PARRY_WIN * 60));
      this.decals.add('ring0.12', () => G.ring(0.12), p.x, p.y, 0, C.calm, 0.9, r, r);
    }
    if (p.act === A.QTE) this.decals.add('ring0.08', () => G.ring(0.08), p.x, p.y, t / 10, C.calm, 0.9, 1.1, 1.1);
    // La pieza fijada (el GOLPE va a ella): un aro fino blanco
    if (!CB && !s.over && (p.act === A.NONE || p.act === A.ATK || p.act === A.GUARD || p.act === A.PARRY)) {
      const lf = s.foes.find(f => f.id === p.lock && grounded(f));
      if (lf && lf.st !== 'roto') this.decals.add('ring0.06', () => G.ring(0.06), lf.x, lf.y, 0, C.white, 0.45, lf.r + 0.3, lf.r + 0.3);
    }
    // El JAQUE: las piezas que faltan, marcadas en dorado
    if (p.act === A.ULT) for (const id of p.ult) {
      const f = s.foes.find(o => o.id === id && grounded(o));
      if (f && f.st !== 'roto') this.decals.add('ring0.12', () => G.ring(0.12), f.x, f.y, -t / 8, C.gold, 0.85, f.r + 0.45, f.r + 0.45);
    }
    // Barrido del golpe (smear) del Alfil (el del Caballo es el del ZARPAZO, arriba)
    if (p.act === A.ATK && p.cls === 'alfil') {
      const cb = COMBO[p.combo];
      if (e >= cb.st - 1 && e < cb.st + cb.ac + 3) {
        const fade = e < cb.st + cb.ac ? 0.85 : 0.85 * (1 - (e - cb.st - cb.ac) / 3);
        this.decals.add('smear' + p.combo, () => G.sector(c.ATK_REACH * (p.combo === 2 ? 1.15 : 1), 150, 0.35), p.x, p.y, -ang(p.dx, p.dy), p.combo === 2 ? C.gold : C.white, fade, 1, 1, 0.35);
      }
    }
    // Estela de la DIAGONAL, el JAQUE, el derribo, la contra y el salto
    this.trail.unshift([p.x, p.y]);
    this.trail.length = 12;
    const ghosting = p.act === A.DIAG || p.act === A.ULT || p.act === A.TAKE || p.act === A.COUNTER && e < 6 || p.act === A.JUMP && hh > 0;
    this.ghosts.forEach((g, i) => {
      const q = this.trail[(i + 1) * 2];
      g.visible = ghosting && !!q;
      if (q) g.position.set(q[0], 0.7 + hh * 0.6, q[1]), g.material.opacity = 0.35 * (1 - i / 4), g.material.color.setHex(p.act === A.TAKE || p.act === A.ULT ? C.gold : fz ? C.fz : C.calm);
    });
    // Alcance del derribo y su objetivo
    const tgt = s.over ? null : takeTarget(s, c);
    if (tgt) this.decals.add('takeT', () => G.ring(0.12), tgt.x, tgt.y, t / 20, C.gold, 0.9, tgt.r + 0.45, tgt.r + 0.45);

    // Piezas
    const seen = new Set<number>();
    for (const f of s.foes) {
      seen.add(f.id);
      let v = this.foes.get(f.id);
      if (!v || (v as FoeView & { kind?: Kind }).kind !== f.kind) {
        if (v) disposeModel(this.root, v.g);
        v = foeModel(f.kind);
        (v as FoeView & { kind?: Kind }).kind = f.kind;
        v.born = t;
        this.foes.set(f.id, v);
        this.root.add(v.g);
      }
      this.drawFoe(s, c, f, v, dt);
    }
    for (const [id, v] of this.foes) if (!seen.has(id)) { disposeModel(this.root, v.g); this.foes.delete(id); }

    // El campo de cada Ancla: ahí no hay SALTO ni DIAGONAL (apagado mientras está ROTA)
    for (const f of s.foes) {
      if (f.kind !== 'ancla' || !grounded(f) || f.st === 'roto') continue;
      const inside = Math.hypot(p.x - f.x, p.y - f.y) <= c.ANCHOR_R;
      this.decals.add('ring0.03', () => G.ring(0.03), f.x, f.y, 0, C.anchor, inside ? 0.85 : 0.5, c.ANCHOR_R, c.ANCHOR_R);
      this.decals.add('disc', () => G.disc(), f.x, f.y, 0, C.anchor, inside ? 0.12 : 0.06, c.ANCHOR_R, c.ANCHOR_R);
    }
    // El fuego del Brasero: quema mientras estés encima (el SALTO pasa por arriba); se apaga al final
    for (const fi of s.fires) {
      const left = (fi.until - t) / 60, k = Math.min(1, left / 1.2), fl = 0.28 + 0.08 * Math.sin(t / 3 + fi.x * 3);
      this.decals.add('disc', () => G.disc(), fi.x, fi.y, 0, C.fire, fl * k, fi.r, fi.r);
      this.decals.add('ring0.06', () => G.ring(0.06), fi.x, fi.y, t / 30, C.fire, 0.75 * k, fi.r, fi.r);
    }
    // Cruces donde van a caer piezas
    for (const m of s.marks) {
      const k = Math.min(1, (t - m.t0) / Math.max(1, m.at - m.t0)), col = m.kind === 'colgada' ? C.gold : C.mark, pulse = 0.55 + 0.35 * Math.sin(t / 4);
      this.decals.add('crossA', () => G.bar(), m.x, m.y, Math.PI / 4, col, pulse, 1.1, 1.4);
      this.decals.add('crossA', () => G.bar(), m.x, m.y, -Math.PI / 4, col, pulse, 1.1, 1.4);
      this.decals.add('ring0.1', () => G.ring(0.1), m.x, m.y, 0, col, 0.7, lerp(1.6, 0.4, k), lerp(1.6, 0.4, k));
    }
    // Morteros: el círculo ROJO se llena hasta que cae
    let bi = 0;
    for (const sh of s.shells) {
      const k = Math.min(1, (t - sh.t0) / (sh.land - sh.t0)), col = sh.fire ? C.fire : C.red; // la brasa del Brasero, naranja
      this.decals.add('ring0.1', () => G.ring(0.1), sh.x, sh.y, 0, col, 0.9, sh.r, sh.r);
      this.decals.add('disc', () => G.disc(), sh.x, sh.y, 0, col, 0.35, sh.r * k, sh.r * k);
      if (k > 0.6) { const b = this.ball(bi++); b.position.set(sh.x, lerp(9, 0.2, (k - 0.6) / 0.4), sh.y); b.material.color.setHex(sh.fire ? C.fire : 0x2a2a30); b.scale.setScalar(sh.fire ? 0.22 : 0.3); }
    }
    for (const b of s.bolts) {
      const m = this.ball(bi++);
      m.position.set(b.x, 0.9, b.y), m.material.color.setHex(b.refl ? C.gold : C.white), m.scale.setScalar(0.18);
    }
    for (let i = bi; i < this.balls.length; i++) this.balls[i].visible = false;

    // La corona y la casilla de promoción
    const cr = s.crown;
    this.crown.visible = !!cr && !cr.carried;
    if (cr) {
      if (!cr.carried) this.crown.position.set(cr.x, 0.5 + Math.sin(t / 10) * 0.15, cr.y), this.crown.rotation.y += dt * 2;
      const pulse = 0.6 + 0.3 * Math.sin(t / 6);
      this.decals.add('sq', () => G.square(), cr.tx, cr.ty, 0, C.gold, pulse, 1.5, 1.5);
      this.decals.add('disc', () => G.disc(), cr.tx, cr.ty, 0, C.gold, 0.18, 1.3, 1.3);
      if (!cr.carried) this.decals.add('ring0.1', () => G.ring(0.1), cr.x, cr.y, 0, C.gold, pulse, 0.9, 0.9);
    }

    // Ondas y partículas
    this.waves = this.waves.filter(w => {
      w.t += dt;
      const k = w.t / w.life, r = lerp(w.r0, w.r1, 1 - (1 - k) * (1 - k));
      if (k >= 1) return false;
      this.decals.add('ring0.1', () => G.ring(0.1), w.x, w.y, 0, w.color, 0.9 * (1 - k), r, r, 0.05);
      return true;
    });
    for (const q of this.parts) {
      if (q.life <= 0) continue;
      q.life -= dt;
      if (q.life <= 0) { q.mesh.visible = false; continue; }
      q.vz -= 14 * dt, q.x += q.vx * dt, q.y += q.vy * dt, q.z += q.vz * dt;
      if (q.z < 0.03) q.z = 0.03, q.vz *= -0.3, q.vx *= 0.6, q.vy *= 0.6;
      q.mesh.position.set(q.x, q.z, q.y);
      q.mesh.material.opacity = Math.min(1, q.life / q.max * 2);
    }
    this.decals.end();
  }

  private ball(i: number) {
    let b = this.balls[i];
    if (!b) { b = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: C.white })); this.balls.push(b); this.root.add(b); }
    b.visible = true;
    return b;
  }

  private drawFoe(s: State, c: Cfg, f: Foe, v: FoeView, dt: number) {
    const t = s.t, d = KINDS[f.kind], el = t - f.stT;
    v.g.position.set(f.x, 0, f.y);
    v.g.rotation.y = -ang(f.dx, f.dy);
    v.g.rotation.x = 0;
    // En las manos del Caballo va en alto; lanzada, gira en el aire
    if (f.st === 'held') v.g.position.y = 1.35 + 0.05 * Math.sin(t / 4), v.g.rotation.x = 0.5;
    if (f.st === 'thrown') v.g.position.y = 0.7, v.g.rotation.x = el * 0.5;
    if (f.kind === 'fatuo' && v.top) v.top.position.y = 0.12 * Math.sin(t / 9 + f.id);
    if (f.kind === 'enjambre' && v.top) v.top.position.y = 0.04 * Math.sin(t * 1.7 + f.id * 2), v.g.position.y += 0.08 * Math.sin(t / 5 + f.id);
    if (f.kind === 'verdugo' && v.top) v.top.position.y = f.st === 'wind' ? 0.35 * Math.min(1, el / windF(c, f)) : f.st === 'act' ? -0.25 : 0; // alza el hacha
    if (f.kind === 'tambor' && v.top) v.top.position.y = f.st === 'wind' ? 0.12 * Math.sin(el * 0.9) : 0; // redobla
    if (f.kind === 'brasero' && v.top) v.top.position.y = f.st === 'wind' ? 0.2 * Math.min(1, el / windF(c, f)) : 0.02 * Math.sin(t / 6 + f.id);
    if (f.kind === 'carcelero' && v.top) v.top.position.x = f.st === 'wind' ? 0.25 * Math.min(1, el / windF(c, f)) : f.st === 'act' ? 0.45 : 0; // estira los brazos
    if (f.kind === 'dama' && v.top) v.top.rotation.y = f.st === 'wind' && f.wn === 0 ? 0.9 * Math.min(1, el / windF(c, f)) : f.st === 'act' && f.wn === 0 ? -1.2 : 0; // el barrido
    // Aparece creciendo; muere hundiéndose
    let sc = 1;
    if (f.st === 'spawn') sc = Math.min(1, el / 18);
    if (f.st === 'dead') { sc = Math.max(0.01, 1 - el / 40); v.g.position.y = -el / 60; }
    const stop = t < f.stopT ? (Math.random() - 0.5) * 0.08 : 0;
    v.g.position.x += stop;
    const big = f.elite ? f.r / d.r : 1; // el élite, más grande
    v.g.scale.set(sc * big, sc * big * (f.st === 'wind' ? 1 - 0.12 * Math.min(1, el / windF(c, f)) : 1), sc * big);
    // Brillo: aviso (blanco o rojo, creciendo), roto (amarillo que late), golpeado (destello)
    v.flash = Math.max(0, v.flash - dt * 6);
    let em = 0x000000, ei = 0;
    const red = isRed(f), pur = isPurple(f), wc = pur ? C.purple : red ? C.red : C.white;
    if (f.st === 'wind') em = wc, ei = 0.2 + 0.8 * Math.min(1, el / windF(c, f));
    if (f.st === 'act') em = wc, ei = 1.2;
    if (f.kind === 'dama' && t < f.inv) em = C.mark, ei = 0.5 + 0.3 * Math.sin(t / 2); // enroca
    if (f.st === 'roto') em = C.roto, ei = 0.5 + 0.4 * Math.sin(t / 3);
    if (f.kind === 'colgada') em = C.gold, ei = 0.5;
    if (f.kind === 'fatuo' && f.st !== 'wind' && f.st !== 'act' && f.st !== 'roto') em = C.fatuo, ei = 0.5 + 0.2 * Math.sin(t / 5);
    if (v.flash > 0) em = C.white, ei = Math.max(ei, v.flash);
    for (const m of v.body) m.emissive.setHex(em), m.emissiveIntensity = ei;
    if (f.kind === 'caparazon' && v.top) { // la cúpula se levanta abierta; más dura, más oscura
      const open = f.st === 'open' || f.st === 'roto';
      v.top.position.y = lerp(v.top.position.y, open ? 0.85 : 0.3, Math.min(1, dt * 14));
      v.top.rotation.z = lerp(v.top.rotation.z, open ? 0.5 : 0, Math.min(1, dt * 14));
      (v.body[1] as THREE.MeshStandardMaterial).color.setHex(f.armor < 0.1 ? 0x30363d : 0x4a525c);
    }
    if (f.kind === 'colgada' && v.top) v.top.rotation.y += dt * 3;
    if (f.kind === 'brote') {
      const k = Math.min(1, (t - f.born) / (c.BLOOM_T * 60));
      v.g.scale.setScalar(sc * (0.8 + k * 0.6));
      // la cuenta: un aro que se cierra hasta florecer (rosa cuando falta poco)
      if (f.st !== 'dead') this.decals.add('ring0.1', () => G.ring(0.1), f.x, f.y, 0, k > 0.7 ? 0xff6fa8 : 0xd07aa6, 0.5 + 0.4 * k, lerp(1.4, f.r + 0.15, k), lerp(1.4, f.r + 0.15, k));
    }
    if (f.st === 'dead') return;
    // Élite: aro dorado que gira; el Vínculo, unido a su pareja; potenciada por el Tambor: aro naranja
    if (f.elite) this.decals.add('ring0.05', () => G.ring(0.05), f.x, f.y, t / 20, C.gold, 0.7, f.r + 0.4, f.r + 0.4);
    if (f.elite === 'vinculo') {
      const o = s.foes.find(q => q.id === f.link && grounded(q));
      if (o) this.decals.add('rect', () => G.rect(), f.x, f.y, -ang(o.x - f.x, o.y - f.y), C.gold, 0.45, Math.hypot(o.x - f.x, o.y - f.y), 0.08);
    }
    if (t < f.buffT) this.decals.add('ring0.06', () => G.ring(0.06), f.x, f.y, -t / 10, C.drum, 0.65, f.r + 0.25, f.r + 0.25);
    // Avisos en el piso
    const rot = -ang(f.dx, f.dy);
    if (f.kind === 'dama' && (f.st === 'wind' || f.st === 'act')) { // la Dama: el barrido, la embestida y el agarre
      const k = f.st === 'act' ? 1 : Math.min(1, el / windF(c, f)), flash = f.st === 'act' ? 0.9 : 0.4;
      if (f.wn === 1 || f.wn === 2) {
        if (f.st === 'wind') { // la línea ROJA hasta donde termina, con su ancho
          const L = Math.hypot(f.tx - f.x, f.ty - f.y), r2 = -ang(f.tx - f.x, f.ty - f.y);
          this.decals.add('rect', () => G.rect(), f.x, f.y, r2, C.red, 0.2, L + f.r, f.r * 2);
          this.decals.add('rect', () => G.rect(), f.x, f.y, r2, C.red, flash, (L + f.r) * k, f.r * 2);
        }
      } else {
        const a = f.wn === 3 ? DAMA.grab : d.melee!, col = f.wn === 3 ? C.purple : C.white;
        this.decals.add('secD' + f.wn, () => G.sector(a.reach, a.arc), f.x, f.y, rot, col, 0.18);
        this.decals.add('secD' + f.wn, () => G.sector(a.reach, a.arc), f.x, f.y, rot, col, flash, k, k);
      }
    } else if (f.st === 'wind' && d.drum) { // el redoble: el anillo del alcance se llena
      const k = Math.min(1, el / windF(c, f));
      this.decals.add('ring0.03', () => G.ring(0.03), f.x, f.y, 0, C.drum, 0.6, c.DRUM_R, c.DRUM_R);
      this.decals.add('ring0.06', () => G.ring(0.06), f.x, f.y, 0, C.drum, 0.8, c.DRUM_R * k, c.DRUM_R * k);
    } else if (f.st === 'wind' || f.st === 'act') {
      const k = f.st === 'act' ? 1 : Math.min(1, el / windF(c, f)), col = wc, flash = f.st === 'act' ? 0.9 : 0.4;
      if (d.melee) {
        const m = d.melee;
        if (m.arc >= 360) {
          this.decals.add('ring0.06', () => G.ring(0.06), f.x, f.y, 0, col, 0.8, m.reach, m.reach);
          this.decals.add('disc', () => G.disc(), f.x, f.y, 0, col, flash, m.reach * k, m.reach * k);
        } else {
          this.decals.add('sec' + f.kind, () => G.sector(m.reach, m.arc), f.x, f.y, rot, col, 0.18);
          this.decals.add('sec' + f.kind, () => G.sector(m.reach, m.arc), f.x, f.y, rot, col, flash, k, k);
        }
      } else if (d.lunge && f.st === 'wind') {
        this.decals.add('rect', () => G.rect(), f.x, f.y, rot, col, 0.18, d.lunge.len, 0.9);
        this.decals.add('rect', () => G.rect(), f.x, f.y, rot, col, flash, d.lunge.len * k, 0.9);
      } else if (d.shot && f.st === 'wind') {
        this.decals.add('rect', () => G.rect(), f.x, f.y, rot, C.white, 0.15 + 0.5 * k, 9, 0.06);
      }
    }
    if (f.st === 'roto') this.decals.add('ring0.12', () => G.ring(0.12), f.x, f.y, t / 12, C.roto, 0.8, f.r + 0.25, f.r + 0.25);
    if (f.st === 'open') this.decals.add('ring0.12', () => G.ring(0.12), f.x, f.y, 0, C.white, 0.6 + 0.3 * Math.sin(t / 3), f.r + 0.3, f.r + 0.3);
    if (f.kind === 'colgada') this.decals.add('ring0.08', () => G.ring(0.08), f.x, f.y, 0, C.gold, 0.8, f.r + 0.35, f.r + 0.35);
  }

  render() { this.renderer.render(this.scene, this.cam); }
}
