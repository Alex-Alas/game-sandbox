// Render de la prueba en gris (F1–F2): Three.js con cámara ortográfica isométrica fija, primitivas grises, la sala como
// maqueta flotando en negro y los avisos pintados en el piso con el idioma del juego (BLANCO se para, ROJO se esquiva).
// Las dos clases (el Alfil y el Caballo, que salta en arco y marca su presa) y las contras (el Erizo con sus púas
// adelante, el Fuego Fatuo que flota y el Ancla con su campo en el piso). F3: el nivel 1 (Escudero con su escudo,
// Brasero y su fuego en el piso, Tambor y el anillo del redoble, Carcelero MORADO), los élites (aro dorado, más
// grandes; el Vínculo, unido a su pareja) y la Dama (la línea ROJA de la embestida, el agarre MORADO, el enroque).
// Solo dibuja: lee el estado de la sim y sus eventos. El aspecto (materiales, sala, luces, post-proceso) lo pone el ESTILO
// activo (`ST`, src/estilos/): lo que un estilo no define queda como en la prueba en gris.
import * as THREE from 'three';
import { W, H, PILLARS } from './sim/arena.ts';
import { A, HZ, sec, newState, type State, type Foe, type Kind, type St, type Ev } from './sim/state.ts';
import type { Cfg } from './sim/params.ts';
import { KINDS, windF, isRed, isPurple, spawnFoe } from './sim/foes.ts';
import { DAMA } from './sim/boss.ts';
import { COMBO, takeTarget, jaqueReady } from './sim/hero.ts';
import { ZCB, heroHeight, frenzied } from './sim/caballo.ts';
import { grounded } from './sim/combat.ts';
import type { Estilo, Rol, MatEm, ModeloId } from './estilos/tipos.ts';
import { GRIS } from './estilos/gris.ts';
import { animFoe, nuevaPose, tiempos, tieneAnim, type Pose, type Parte, type Tiempos } from './anim.ts';
import { Fx, TIPO, PESOS, type Golpe, type Peso, type Tipo } from './fx3d.ts';

const C = { white: 0xf4f1e8, red: 0xff3b30, gold: 0xf2c14e, calm: 0x7fd8ff, roto: 0xffd23f, mark: 0x9fb4ff, ink: 0x07070b, fz: 0xff8a3c, fatuo: 0xbfffd0, anchor: 0x6f8cff, feint: 0xd6c8ff, purple: 0xb06aff, fire: 0xff7a1c, drum: 0x88c860 }; // drum: verde, lejos del DORADO (el ámbar de antes estaba a 0,04)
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

// Una celda de la vitrina de telegrafía: la pieza, su línea de tiempo (aviso wf, golpe af, recobro rf; `ranged`: sin golpe propio),
// el cuadro de esa línea que se muestra (`total`: pasa por todo lo anterior, así los tells largan como en el juego) y el estado/cuadro de ahora
type TeleCell = { f: Foe, st: St, el: number, wf: number, af: number, rf: number, ranged: boolean, total: number, rest: boolean, cap: boolean };
// top/top2: las sub-partes que anima la pose (marcadas con userData.rol en foeModel; bindParts las vuelve a buscar después del
// hook modelo() del estilo) y tb/tb2 su transformación de reposo. rol: todas las partes con marca. sm: la posición suavizada de
// la cúpula del Caparazón (abierto/cerrado). lt: el último cuadro de la sim en que se emitieron tells (una vez por cuadro).
type Base = { px: number, py: number, pz: number, rx: number, ry: number, rz: number, sx: number, sy: number, sz: number };
type FoeView = { g: THREE.Group, body: MatEm[], top?: THREE.Object3D, top2?: THREE.Object3D, tb?: Base, tb2?: Base, rol?: Record<string, THREE.Object3D>, sm?: { y: number, rz: number }, flash: number, born: number, lt?: number, hs?: number, sq?: number, ll?: number, bs?: [number, number, number] }; // hs: hitstop visual que le queda (s); sq: aplastamiento del golpe (1 → 0); ll: último cuadro de la sim con líneas de embestida

let ST: Estilo = GRIS; // el estilo activo (lo fija el constructor de View)
function mat(color: number, rol: Rol = 'pieza'): MatEm { return ST.mat?.(color, rol) ?? new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05 }); }
function mesh(geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z), o.castShadow = true, o.receiveShadow = true;
  return o;
}
// `brilla`: la corona de una oportunidad (la colgada, la que se lleva a promoción) se enciende en DORADO; la de la Dama es adorno y no
function crownMesh(brilla = true): THREE.Group {
  const g = new THREE.Group(), m = ST.mat?.(C.gold, 'oro') ?? new THREE.MeshStandardMaterial({ color: C.gold, metalness: 0.6, roughness: 0.3 });
  if (brilla) m.emissive.setHex(C.gold), m.emissiveIntensity = 0.5;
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

// Marca de una sub-parte que anima la pose de anticipación (anim.ts): `userData.rol`. Un estilo que reemplace la geometría de
// una parte tiene que conservar la marca (docs/superpowers/arte/BRIEF.md, «Anticipación»). Roles: tubo (Morterista), arma
// (Tirador, Verdugo, Fintero: el pivote es la mano), filo (hoja del Verdugo, de donde saltan chispas), cupula (Caparazón),
// petalos (Flor), llama (Fatuo), alas (Enjambre), escudo (Escudero), brasas (Brasero), palos y tambor (Tambor), brazos
// (Carcelero), brazo (Dama), ancla (Ancla: la barra y el aro) y corona (Colgada).
const rol = <T extends THREE.Object3D>(o: T, r: string): T => { o.userData.rol = r; return o; };

// Un modelo por pieza (gris, reconocible por la silueta)
function foeModel(kind: Kind): FoeView {
  const g = new THREE.Group(), body: MatEm[] = [];
  const M = (c: number) => { const m = mat(c); body.push(m); return m; };
  let top: THREE.Object3D | undefined, top2: THREE.Object3D | undefined;
  switch (kind) {
    case 'peon': { const m = M(0x8d8478); g.add(mesh(new THREE.CylinderGeometry(0.26, 0.36, 0.8, 12), m, 0, 0.4), mesh(new THREE.SphereGeometry(0.22, 14, 10), m, 0, 1.0)); break; }
    case 'colgada': { const m = M(0xb39a5a); g.add(mesh(new THREE.CylinderGeometry(0.26, 0.36, 0.8, 12), m, 0, 0.4), mesh(new THREE.SphereGeometry(0.22, 14, 10), m, 0, 1.0)); const cr = rol(crownMesh(), 'corona'); cr.position.y = 1.25; g.add(cr); top = cr; break; }
    case 'sabueso': { const m = M(0x6e5a4e); g.add(mesh(new THREE.BoxGeometry(1.0, 0.42, 0.42), m, 0, 0.36), mesh(new THREE.BoxGeometry(0.36, 0.3, 0.3), m, 0.58, 0.55), mesh(new THREE.ConeGeometry(0.07, 0.2, 4), m, 0.5, 0.78, 0.1), mesh(new THREE.ConeGeometry(0.07, 0.2, 4), m, 0.5, 0.78, -0.1)); break; }
    case 'morterista': { const m = M(0x5b6470); g.add(mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.7, 14), m, 0, 0.35)); const tube = mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.8, 10), M(0x3f4650), 0.12, 0.95); tube.rotation.z = -0.5; g.add(rol(tube, 'tubo')); top = tube; break; }
    case 'brote': { const m = M(0x6f8a5e); g.add(mesh(new THREE.SphereGeometry(0.3, 12, 10), m, 0, 0.25), mesh(new THREE.ConeGeometry(0.1, 0.35, 6), M(0x8fbf6a), 0, 0.6)); break; }
    case 'flor': { // el tallo y cinco pétalos (en un grupo: la pose los abre y los hace girar)
      const m = M(0x8a5e7a), pm = M(0xb06a8e), petals = rol(new THREE.Group(), 'petalos');
      g.add(mesh(new THREE.CylinderGeometry(0.2, 0.35, 1.2, 10), m, 0, 0.6));
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, p = mesh(new THREE.BoxGeometry(0.7, 0.08, 0.3), pm, Math.cos(a) * 0.4, 1.25, Math.sin(a) * 0.4); p.rotation.y = -a; petals.add(p); }
      g.add(petals); top = petals; break;
    }
    case 'caparazon': { const m = M(0x57606b); g.add(mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.35, 16), m, 0, 0.18)); const dome = rol(mesh(new THREE.SphereGeometry(0.62, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(0x4a525c), 0, 0.3), 'cupula'); g.add(dome); top = dome; break; }
    case 'tirador': { // el arma apunta adelante (+x) y gira desde la mano: apunta y sube antes de disparar
      const m = M(0x7a6d5b), gun = rol(new THREE.Group(), 'arma');
      gun.position.set(0.2, 1.0, 0), gun.add(mesh(new THREE.BoxGeometry(0.8, 0.12, 0.15), M(0x5a4f42), 0.3, 0, 0));
      g.add(mesh(new THREE.BoxGeometry(0.4, 1.3, 0.4), m, 0, 0.65), gun); top = gun; break;
    }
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
      const glow = rol(new THREE.Group(), 'llama'); glow.add(core, tip);
      g.add(glow); top = glow;
      break;
    }
    case 'verdugo': { // grandote encapuchado con un hacha de hoja ancha (adelante, +x)
      const m = M(0x5a4a4a), hood = M(0x2e2626), ir = M(0x8f939a);
      g.add(mesh(new THREE.CylinderGeometry(0.42, 0.58, 1.3, 12), m, 0, 0.65));
      g.add(mesh(new THREE.ConeGeometry(0.34, 0.62, 10), hood, 0, 1.55));
      // El hacha cuelga de un pivote en la mano (0,48; 1,1; 0,25) y el mango sube desde ahí: la pose la levanta por encima y detrás del
      // hombro y la deja caer pasando por arriba. El filo (rol 'filo') es de donde saltan las chispas
      const tilt = new THREE.Group(); tilt.rotation.z = 0.35;
      const blade = rol(mesh(new THREE.BoxGeometry(0.5, 0.42, 0.06), ir, 0.2, 0.86, 0), 'filo');
      tilt.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 6), M(0x4a3b2c), 0, 0.4, 0), blade);
      const axe = rol(new THREE.Group(), 'arma'); axe.position.set(0.48, 1.1, 0.25); axe.add(tilt);
      g.add(axe); top = axe;
      break;
    }
    case 'enjambre': { // un bicho chico de alas cortas (vienen de a muchos)
      const m = M(0x6b6450), w = M(0xb8b2a0);
      g.add(mesh(new THREE.SphereGeometry(0.17, 10, 8), m, 0, 0.55), mesh(new THREE.SphereGeometry(0.1, 8, 6), m, 0.16, 0.6));
      const wing = new THREE.Group();
      wing.add(mesh(new THREE.BoxGeometry(0.18, 0.02, 0.32), w, -0.02, 0.72, 0.16), mesh(new THREE.BoxGeometry(0.18, 0.02, 0.32), w, -0.02, 0.72, -0.16));
      g.add(rol(wing, 'alas')); top = wing;
      break;
    }
    case 'fintero': { // flaco, con capa y un puñal adelante
      const m = M(0x6c6a7e), cape = M(0x3c3a4c);
      g.add(mesh(new THREE.CylinderGeometry(0.2, 0.32, 1.1, 10), m, 0, 0.55), mesh(new THREE.SphereGeometry(0.19, 12, 10), m, 0, 1.25));
      const cp = mesh(new THREE.BoxGeometry(0.08, 0.9, 0.62), cape, -0.24, 0.65);
      cp.rotation.z = -0.15;
      const knife = mesh(new THREE.BoxGeometry(0.45, 0.05, 0.08), M(0xc9cdd4), 0.42, 0.8, 0.18);
      g.add(cp, rol(knife, 'arma')); top = knife;
      break;
    }
    case 'ancla': { // bloque pesado con el ancla clavada y la cadena
      const m = M(0x4c5563), ir = M(0x353b45);
      g.add(mesh(new THREE.BoxGeometry(0.95, 0.75, 0.95), m, 0, 0.38));
      const an = rol(new THREE.Group(), 'ancla'); // la barra, el brazo y el aro: se alzan antes de caer
      an.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.1, 8), ir, 0, 1.2));
      const arm = mesh(new THREE.TorusGeometry(0.32, 0.06, 6, 16, Math.PI), ir, 0, 0.95);
      arm.rotation.z = Math.PI;
      an.add(arm, mesh(new THREE.TorusGeometry(0.12, 0.04, 6, 12), ir, 0, 1.82));
      g.add(an); top = an;
      break;
    }
    // Nivel 1
    case 'escudero': { // un soldado con un escudo alto adelante (+x): de frente no le entra nada
      const m = M(0x7d7a70), sh = M(0x9aa0aa);
      g.add(mesh(new THREE.CylinderGeometry(0.26, 0.36, 1.0, 12), m, 0, 0.5), mesh(new THREE.SphereGeometry(0.2, 12, 10), m, 0, 1.16), mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 12), M(0x55524a), 0, 1.3));
      const shield = mesh(new THREE.BoxGeometry(0.1, 1.05, 0.95), sh, 0.42, 0.68);
      g.add(rol(shield, 'escudo')); top = shield;
      break;
    }
    case 'brasero': { // un caldero con brasas encima (brillan siempre)
      const m = M(0x5e4b40);
      g.add(mesh(new THREE.CylinderGeometry(0.3, 0.42, 0.7, 12), m, 0, 0.35), mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.3, 14, 1, true), M(0x3e322b), 0, 0.85));
      const coals = new THREE.Group(), cm = new THREE.MeshBasicMaterial({ color: C.fire });
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; coals.add(mesh(new THREE.DodecahedronGeometry(0.1), cm, Math.cos(a) * 0.18, 0.95, Math.sin(a) * 0.18)); }
      g.add(rol(coals, 'brasas')); top = coals;
      break;
    }
    case 'tambor': { // el tambor adelante y dos palos que suben y bajan
      const m = M(0x6a5e52), dr = M(0x8a6a4a);
      g.add(mesh(new THREE.CylinderGeometry(0.28, 0.38, 1.0, 12), m, 0, 0.5), mesh(new THREE.SphereGeometry(0.2, 12, 10), m, 0, 1.15));
      const drum = mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.36, 16), dr, 0.38, 0.7);
      drum.rotation.z = Math.PI / 2;
      const sticks = new THREE.Group(), sm = M(0xcfc6b4);
      sticks.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), sm, 0.38, 1.05, 0.15), mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), sm, 0.38, 1.05, -0.15));
      g.add(rol(drum, 'tambor'), rol(sticks, 'palos')); top = sticks, top2 = drum;
      break;
    }
    case 'carcelero': { // flaco y alto, con dos brazos largos adelante y la jaula colgando (MORADO: agarra)
      const m = M(0x5a5266), dk = M(0x3a3444);
      g.add(mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.3, 10), m, 0, 0.65), mesh(new THREE.SphereGeometry(0.2, 12, 10), dk, 0, 1.42));
      const arms = new THREE.Group();
      arms.add(mesh(new THREE.BoxGeometry(0.75, 0.08, 0.08), dk, 0.4, 1.0, 0.2), mesh(new THREE.BoxGeometry(0.75, 0.08, 0.08), dk, 0.4, 1.0, -0.2));
      const cage = mesh(new THREE.TorusGeometry(0.18, 0.03, 6, 12), M(0x8f939a), -0.3, 0.6);
      cage.rotation.y = Math.PI / 2;
      g.add(rol(arms, 'brazos'), cage); top = arms;
      break;
    }
    // El jefe
    case 'dama': { // la Dama de las Criptas: alta, falda ancha, corona de puntas
      const m = M(0x6e6a80), dk = M(0x45415a);
      g.add(mesh(new THREE.CylinderGeometry(0.42, 0.95, 1.7, 20), m, 0, 0.85), mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.5, 16), dk, 0, 1.9),
        mesh(new THREE.SphereGeometry(0.3, 16, 12), m, 0, 2.35), mesh(new THREE.TorusGeometry(0.62, 0.07, 8, 24), dk, 0, 1.0));
      const cr = crownMesh(false); cr.scale.setScalar(1.7); cr.position.y = 2.62; g.add(cr);
      const arm = mesh(new THREE.BoxGeometry(1.2, 0.14, 0.14), dk, 0.55, 1.6, 0.3);
      g.add(rol(arm, 'brazo')); top = arm;
      break;
    }
  }
  return { g, body, top, top2, flash: 0, born: 0 };
}

const T0: Tiempos = { wf: 1, af: 1, rf: 1 };
function putPart(o: THREE.Object3D, b: Base, p: Parte) {
  o.position.set(b.px + p.x, b.py + p.y, b.pz + p.z);
  o.rotation.set(b.rx + p.rx, b.ry + p.ry, b.rz + p.rz);
  o.scale.set(b.sx * p.sx, b.sy * p.sy, b.sz * p.sz);
}
// Después del hook modelo() del estilo: se vuelven a buscar por su marca las sub-partes que anima la pose (si el estilo
// reemplazó un nodo, vale el nuevo mientras conserve userData.rol) y se anota su transformación de reposo
const ROLES: Partial<Record<Kind, [string, string?]>> = {
  morterista: ['tubo'], tirador: ['arma'], flor: ['petalos'], caparazon: ['cupula'], fatuo: ['llama'], verdugo: ['arma'], enjambre: ['alas'],
  fintero: ['arma'], ancla: ['ancla'], escudero: ['escudo'], brasero: ['brasas'], tambor: ['palos', 'tambor'], carcelero: ['brazos'], dama: ['brazo'], colgada: ['corona'],
};
const baseOf = (o: THREE.Object3D): Base => ({ px: o.position.x, py: o.position.y, pz: o.position.z, rx: o.rotation.x, ry: o.rotation.y, rz: o.rotation.z, sx: o.scale.x, sy: o.scale.y, sz: o.scale.z });
function bindParts(v: FoeView, kind: Kind) {
  const rm: Record<string, THREE.Object3D> = {};
  v.g.traverse(o => { const r = o.userData.rol as string | undefined; if (r && !rm[r]) rm[r] = o; });
  v.rol = rm;
  const rr = ROLES[kind];
  if (rr) { v.top = rm[rr[0]] ?? v.top; v.top2 = rr[1] ? rm[rr[1]] ?? v.top2 : v.top2; }
  v.tb = v.top ? baseOf(v.top) : undefined, v.tb2 = v.top2 ? baseOf(v.top2) : undefined;
  if (kind === 'caparazon' && v.tb) v.sm = { y: v.tb.py, rz: v.tb.rz };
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
  hero = new THREE.Group(); alfil = new THREE.Group(); caballo = new THREE.Group(); heroBody: MatEm; heroCrown: THREE.Group; ghosts: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
  pips: THREE.Mesh[] = [];
  foes = new Map<number, FoeView>();
  balls: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
  crown: THREE.Group;
  fx: Fx;                      // partículas del aire, sombras y manchas del piso (src/fx3d.ts): un pool, tope MAX_VIVAS
  waves: unknown[] = [];       // (compat: main.ts lo vacía al entrar a una sala; los aros ahora son Fx.onda)
  hsT = 0;                     // hitstop visual (s): mientras dura, las partículas y el cuerpo de la víctima esperan; la sim sigue
  private tSh = 0; private hx = 0; private hy = 0;   // reloj del sacudón (sigue corriendo en el hitstop) y dónde está el héroe (dirección de los golpes)
  // Cantidad de partículas de impacto (los estilos pueden bajarla; en el teléfono, innerWidth < 900, sale además ×0,6)
  get fxEscala() { return this.fx.escala; } set fxEscala(v: number) { this.fx.escala = v; }
  // El pool de partículas (compat: main.ts begin() lo apaga con p.life = 0)
  get parts() { return this.fx.partes; }
  trail: [number, number][] = [];
  sun: THREE.DirectionalLight;
  st: Estilo; animSala?: { update?(t: number, dt: number): void };
  fixedTarget: THREE.Vector3 | null = null; // vitrina (elenco): la cámara no sigue al héroe
  private ray = new THREE.Raycaster(); private v = new THREE.Vector3(); private tv = new THREE.Vector3(); private pose: Pose = nuevaPose();

  constructor(canvas: HTMLCanvasElement, shadows: boolean, estilo: Estilo = GRIS) {
    ST = this.st = estilo;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: estilo.antialias ?? true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(1.5, devicePixelRatio));
    this.renderer.shadowMap.enabled = shadows, this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene.background = new THREE.Color(estilo.fondo ?? C.ink);
    this.scene.add(this.root);
    this.fx = new Fx(this.root);
    this.decals = new Decals(this.root);
    const sun = this.sun = new THREE.DirectionalLight(0xffe2c0, 1.6);
    sun.position.set(W / 2 - 9, 20, H / 2 - 6), sun.target.position.set(W / 2, 0, H / 2);
    sun.castShadow = true, sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 60 });
    this.scene.add(sun, sun.target);
    if (ST.luces) ST.luces(this);
    else {
      this.scene.add(new THREE.HemisphereLight(0xbfd0ff, 0x1a1420, 1.1));
      for (const [x, z] of [[4, 0.5], [W - 4, 0.5], [0.5, H / 2]]) { const l = new THREE.PointLight(0xffa860, 6, 9, 1.6); l.position.set(x, 2.2, z); this.scene.add(l); }
    }
    if (ST.sala) this.animSala = ST.sala(this) || undefined;
    else this.buildRoom();
    // El héroe: el Alfil (cuerpo claro, mitra en punta, nariz que marca a dónde mira) o el Caballo (la cabeza de la
    // pieza de ajedrez: cuello inclinado, hocico hacia adelante, orejas y crin oscura)
    const hm = this.heroBody = ST.mat?.(0xe8e2d0, 'heroe') ?? new THREE.MeshStandardMaterial({ color: 0xe8e2d0, roughness: 0.7 });
    this.alfil.add(mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.95, 16), hm, 0, 0.48), mesh(new THREE.SphereGeometry(0.24, 16, 12), hm, 0, 1.18),
      mesh(new THREE.ConeGeometry(0.2, 0.42, 14), hm, 0, 1.52), mesh(new THREE.BoxGeometry(0.2, 0.12, 0.14), mat(0x3a3440, 'heroe'), 0.3, 0.95));
    {
      const dark = mat(0x3a3440, 'heroe'), neck = mesh(new THREE.BoxGeometry(0.42, 0.85, 0.36), hm, 0.02, 0.9);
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
    ST.modelo?.(this, 'alfil', this.alfil, [hm]), ST.modelo?.(this, 'caballo', this.caballo, [hm]);
    ST.listo?.(this);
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
    const slab = new THREE.Mesh(new THREE.BoxGeometry(W + 1, 1.4, H + 1), mat(0x23232c, 'piso'));
    slab.position.set(W / 2, -0.71, H / 2);
    this.root.add(slab);
    const wm = mat(0x5a5f6c, 'muro'), lm = mat(0x4d5260, 'muro');
    const wall = (x0: number, z0: number, x1: number, z1: number, h: number, m: THREE.Material) => {
      const o = mesh(new THREE.BoxGeometry(x1 - x0, h, z1 - z0), m, (x0 + x1) / 2, h / 2, (z0 + z1) / 2);
      this.root.add(o);
    };
    // Atrás (norte y oeste) altas; adelante (sur y este) bajas, cortadas para ver adentro
    wall(-0.5, -0.5, W + 0.5, 0, 2.4, wm), wall(-0.5, 0, 0, H + 0.5, 2.4, wm);
    wall(0, H, W + 0.5, H + 0.5, 0.35, lm), wall(W, 0, W + 0.5, H, 0.35, lm);
    for (const b of PILLARS) {
      wall(b.x0, b.y0, b.x1, b.y1, 2.6, mat(0x666b78, 'muro'));
      const cap = mesh(new THREE.BoxGeometry(b.x1 - b.x0 + 0.3, 0.25, b.y1 - b.y0 + 0.3), mat(0x777c8a, 'muro'), (b.x0 + b.x1) / 2, 2.72, (b.y0 + b.y1) / 2);
      this.root.add(cap);
      this.root.children.slice(-2).forEach(o => o.userData.pilar = true);
    }
    // Antorchas (solo la llama; la luz es la PointLight)
    for (const [tx, tz] of [[4, 0.5], [W - 4, 0.5], [0.5, H / 2]]) {
      this.root.add(mesh(new THREE.BoxGeometry(0.12, 0.5, 0.12), mat(0x3a3036, 'prop'), tx, 1.8, tz));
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
    ST.tamano?.(this, w, h);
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

  // Un estallido de chispas en todas direcciones (compat con quien lo llamaba; las recetas de los eventos usan Fx.golpe, ver onEvents)
  burst(x: number, y: number, n: number, color: number, speed = 5, up = 4, life = 0.5, size = 0.09) { this.fx.chispas(x, y, 0.6, n, 0, Math.PI, speed, color, life, size * 0.5); }
  // Un aro tendido en el piso que se afina y se erosiona (antes era un calco de color plano que solo se apagaba)
  wave(x: number, y: number, r0: number, r1: number, life: number, color: number) { this.fx.onda(x, y, r0, r1, color, life); }

  // Una partícula con velocidad dirigida y gravedad propia (g < 0 sube: el humo). Es del mismo pool que todo lo demás (tope MAX_VIVAS
  // de fx3d.ts). Los «tells» de las piezas (tells()) la usan; `tipo` elige la forma (por defecto, una bocanada de polvo). No usa
  // Math.random sino el LCG de Fx, para que la vitrina de la escena 11 salga igual.
  emit(x: number, y: number, h: number, vx: number, vy: number, vz: number, color: number, life: number, size: number, g = 14, tipo: Tipo = TIPO.POLVO) {
    this.fx.emitir(tipo, x, y, h, vx, vy, vz, color, life, size, g);
  }
  private rn = 12345;
  private rnd() { this.rn = (this.rn * 16807) % 2147483647; return this.rn / 2147483647 - 0.5; } // −0,5…0,5

  // Un punto del modelo de una pieza (en su sub-parte con marca `rol`) en el mundo; null si el estilo no tiene esa parte
  private at(v: FoeView, r: string, x: number, y: number, z: number): THREE.Vector3 | null {
    const o = v.rol?.[r];
    if (!o) return null;
    v.g.updateMatrixWorld(true);
    return o.localToWorld(this.tv.set(x, y, z));
  }

  // Los «tells»: lo que sale de la pieza mientras avisa, golpea y recobra (polvo del Sabueso, chispa del hacha, humo del tubo,
  // brasas…). Máximo 2 partículas por pieza y por cuadro de la sim, de colores neutros o del propio material (nunca el color
  // exacto de una señal del piso: no se confunden con el aviso) y chicas, bajas y cortas: no tapan ni ensucian el calco.
  // La cadencia sale del reloj de la sim (s.t), no de `el`: así una vitrina con la pose congelada sigue largando.
  private tells(s: State, c: Cfg, f: Foe, v: FoeView, el: number, dt: number) {
    if (dt <= 0 || v.lt === s.t) return;
    const t = s.t, st = f.st;
    if (st !== 'wind' && st !== 'act' && st !== 'rec' && !(f.kind === 'brasero' && st === 'move')) return;
    v.lt = t;
    const r = (k = 1) => this.rnd() * k, p = v.g.position, ux = f.dx, uy = f.dy, k = st === 'wind' ? Math.min(1, el / windF(c, f)) : 1;
    let q: THREE.Vector3 | null;
    switch (f.kind) {
      case 'sabueso': // polvo: patea hacia atrás al agacharse, a la carrera y al frenar
        if (st === 'wind' && t % 5 === 0) this.emit(p.x - ux * 0.3, p.z - uy * 0.3, 0.06, -ux * 0.8 + r(), -uy * 0.8 + r(), 0.5, 0x9a8f7e, 0.35, 0.09, 6);
        else if (st === 'act' && t % 2 === 0) this.emit(p.x - ux * 0.5, p.z - uy * 0.5, 0.08, -ux * 1.6 + r(), -uy * 1.6 + r(), 0.9, 0x9a8f7e, 0.4, 0.12, 6);
        else if (st === 'rec' && el < 14 && t % 3 === 0) this.emit(p.x + ux * 0.4, p.z + uy * 0.4, 0.08, ux * 1.4 + r(), uy * 1.4 + r(), 0.6, 0x9a8f7e, 0.4, 0.1, 6);
        break;
      case 'verdugo': // chispa de acero en el filo del hacha: se carga al subirla y salta al caer
        if ((st === 'wind' && k > 0.45 && t % 6 === 0) || (st === 'act' && el < 3)) {
          q = this.at(v, 'filo', 0, 0, 0);
          for (let i = 0; q && i < (st === 'act' ? 2 : 1); i++) this.emit(q.x, q.z, q.y, r(2.4), r(2.4), 1.2 + r(1.6), 0xcfd6df, 0.22, 0.07, 10, TIPO.CHISPA);
        }
        break;
      case 'morterista': // humo gris por la boca del tubo: un hilo al cargar y la bocanada al disparar
        q = (st === 'rec' && el < 14 && t % 2 === 0) || (st === 'wind' && k > 0.6 && t % 8 === 0) ? this.at(v, 'tubo', 0, 0.42, 0) : null;
        if (q) this.emit(q.x, q.z, q.y, r(0.5), r(0.5), 0.8, 0x8d9096, st === 'rec' ? 0.8 : 0.5, st === 'rec' ? 0.17 : 0.1, -1.5);
        break;
      case 'tirador': // bocanada corta en la boca del arma al disparar
        if (st === 'rec' && el < 3 && (q = this.at(v, 'arma', 0.72, 0, 0))) this.emit(q.x, q.z, q.y, ux * 1.6 + r(), uy * 1.6 + r(), 0.3, 0xcfcdc6, 0.28, 0.1, -0.5);
        break;
      case 'brasero': // brasas que saltan de las brasas: más cuanto más cargado; una de vez en cuando en reposo
        if ((st === 'wind' && t % 2 === 0) || (st !== 'wind' && st !== 'act' && t % 14 === 0)) {
          q = this.at(v, 'brasas', 0, 0.95, 0);
          if (q) this.emit(q.x + r(0.3), q.z + r(0.3), q.y, r(0.6), r(0.6), 1.4 + k, 0xffa94d, 0.5, 0.05, 2, TIPO.BRASA);
        }
        break;
      case 'ancla': // el golpe al piso: polvo que sale en anillo
        if (st === 'act' && el < 4) for (let i = 0; i < 2; i++) { const a = (t * 2.399 + i * 3.1) % (Math.PI * 2); this.emit(p.x + Math.cos(a) * 0.7, p.z + Math.sin(a) * 0.7, 0.06, Math.cos(a) * 2.5, Math.sin(a) * 2.5, 0.7, 0x8a8478, 0.4, 0.1, 8); }
        break;
      case 'dama': // polvo: la embestida arrastra una estela y el barrido levanta un anillo corto
        if (f.wn === 1 || f.wn === 2) { if ((st === 'act' || (st === 'rec' && el < 20)) && t % 2 === 0) this.emit(p.x - ux * 0.8, p.z - uy * 0.8, 0.08, -ux * 1.6 + r(), -uy * 1.6 + r(), 0.8, 0x8f8c99, 0.5, 0.22, 6); }
        else if (st === 'act' && el < 3) for (let i = 0; i < 2; i++) { const a = (t * 2.399 + i * 3.1) % (Math.PI * 2); this.emit(p.x + Math.cos(a) * 1.1, p.z + Math.sin(a) * 1.1, 0.06, Math.cos(a) * 2.2, Math.sin(a) * 2.2, 0.6, 0x8f8c99, 0.45, 0.2, 8); }
        break;
      case 'flor': // motas de pétalo que se sueltan al girar
        if (st === 'act' && t % 2 === 0) { const a = (t * 2.399) % (Math.PI * 2); this.emit(p.x + Math.cos(a) * 0.9, p.z + Math.sin(a) * 0.9, 1.2, Math.cos(a) * 2.2, Math.sin(a) * 2.2, 0.4, 0xb06a8e, 0.5, 0.07, 4); }
        break;
    }
  }

  // ---- Efectos que salen de los eventos de la sim (recetas de src/fx3d.ts: en el mismo cuadro, estallido + estrella + aro + chispas +
  // brasas, y tres pesos que escalan todo). Las señales del piso no se tocan: lo de acá es del aire, chico y de vida corta.
  // Aplica una receta: partículas, sacudón y hitstop visual del render (`hs` cuadros: congela partículas y el cuerpo de la víctima; la sim
  // sigue) y, si hay `id`, destello + aplastamiento de la pieza golpeada. Las opciones pisan lo que da el peso.
  private pega(x: number, y: number, o: Golpe, op: { id?: number, sh?: number, hs?: number, h?: number } = {}) {
    const w = this.fx.golpe(x, y, op.h ?? 0.7, o);
    this.shake = Math.max(this.shake, op.sh ?? w.sh);
    const hs = (op.hs ?? w.hs) / 60;
    if (hs > 0 && !this.gal) this.hsT = Math.max(this.hsT, hs);
    this.victima(op.id, w.fl, w.sq, hs);
  }
  // Destello (emisivo blanco), aplastamiento y hitstop del cuerpo de la pieza golpeada
  private victima(id: number | undefined, fl: number, sq = 0, hs = 0) {
    const v = id === undefined ? undefined : this.foes.get(id);
    if (!v) return;
    v.flash = Math.max(v.flash, fl), v.sq = Math.max(v.sq ?? 0, sq);
    if (hs > 0 && !this.gal) v.hs = Math.max(v.hs ?? 0, hs);
  }
  // Hacia dónde sale un golpe que viene del héroe (en el plano de la sim)
  private dirDe(x: number, y: number) { return Math.hypot(x - this.hx, y - this.hy) < 0.05 ? undefined : Math.atan2(y - this.hy, x - this.hx); }
  // Peso del golpe a una pieza: por daño y origen (lo blindado, siempre liviano)
  private pesoHit(e: Ev): Peso {
    const d = e.dmg as number, src = e.src as string;
    if (e.armor || d <= 0) return 0;
    if (src === 'clavada' || src === 'derribo') return 2;
    if (src === 'zarpazo') return d >= 9 ? 1 : 0;
    if (src === 'golpe') return d >= 16 ? 1 : 0;
    return d >= 26 ? 2 : d >= 12 ? 1 : 0;
  }
  // De estos orígenes ya habla su propio evento (counter, diagCut, jaqueHit, land, rip, takedown…): el `hit` solo suma destello y cuerpo
  private static PROPIO = new Set(['derribo', 'desgarro', 'jaque', 'diagonal', 'contra', 'clavada', 'salto', 'despeje', 'desvio']);

  onEvents(evs: Ev[]) {
    const F = { chispa: 0xffe7b0, acero: 0xcfd8e6, piedra: 0x8d8478, polvo: 0x9a8f7e, hueso: 0xe8e2d0, brasa: 0xb87040, humo: 0x6f6a72, sangre: 0xb03040 }; // brasa y sangre, lejos del DORADO, el NARANJA y el ROJO de los avisos
    for (const e of evs) {
      const x = e.x as number, y = e.y as number, id = e.id as number | undefined;
      switch (e.k) {
        case 'hit': {
          const p = this.pesoHit(e), arm = !!e.armor;
          if (View.PROPIO.has(e.src as string)) { this.victima(id, PESOS[p].fl, PESOS[p].sq); break; }
          this.pega(x, y, { p, c: arm ? F.acero : F.chispa, po: p && !arm ? F.polvo : undefined, es: p === 2 ? F.piedra : undefined, br: p && !arm ? F.brasa : undefined, dir: this.dirDe(x, y), m: p === 2 ? 1 : undefined, mr: 0.6 }, { id, sh: p === 0 ? 0 : undefined });
          break;
        }
        case 'clang': this.pega(x, y, { p: 0, c: F.acero, dir: this.dirDe(x, y) }, { sh: 0 }); break;
        case 'parry': this.pega(x, y, { p: 1, c: C.calm, ar: 0xeaffff }, { sh: 0.18, hs: 3 }); this.wave(x, y, 0.4, 2.2, 0.35, C.calm); break;
        case 'block': this.pega(x, y, { p: 0, c: F.acero, po: F.polvo }, { sh: 0.08 }); break;
        case 'hurt': this.pega(x, y, { p: (e.dmg as number) >= 20 ? 2 : 1, c: F.sangre, ar: 0xffd9d2, po: 0x4a2a30 }, { sh: 0.3, hs: 2 }); break;
        // El Alfil: la contra, el DESPEJE y el JAQUE
        case 'qte': this.wave(x, y, 1.6, 0.4, 0.3, C.calm); break;
        case 'counter': this.pega(x, y, { p: e.kind === 'contra' ? 2 : 1, c: e.kind === 'contra' ? F.chispa : C.calm, ar: 0xffffff, po: e.kind === 'contra' ? F.polvo : undefined, br: e.kind === 'contra' ? F.brasa : undefined, dir: Math.atan2(e.dy as number, e.dx as number) }, { id, sh: 0.15 }); if (e.kind === 'desvio') this.wave(x, y, 0.3, 1.6, 0.3, C.calm); break;
        case 'diagCut': this.pega(x, y, { p: 1, c: C.calm, ar: 0xeaffff, dir: this.dirDe(x, y) }, { id, sh: 0.2 }); this.wave(x, y, 0.3, 1.8, 0.35, C.calm); break;
        case 'diag': { // el deslizamiento: líneas de velocidad hacia donde va y polvo atrás
          const a = Math.atan2((e.y1 as number) - (e.y0 as number), (e.x1 as number) - (e.x0 as number));
          this.fx.lineas(e.x0 as number, e.y0 as number, 0.8, a, 5, 1.4, 0xeaffff, 0.7), this.fx.polvo(e.x0 as number, e.y0 as number, 0.12, 3, 0.2, F.polvo, 1.2, -Math.cos(a), -Math.sin(a));
          break;
        }
        case 'parryMiss': this.wave(x, y, 0.8, 0.3, 0.25, 0x8a8f99); break;
        case 'shoveStart': this.wave(x, y, 1.6, 0.4, 0.12, C.white); break;
        case 'shove': this.wave(x, y, 0.4, e.r as number, 0.3, C.white); this.pega(x, y, { p: 1, c: F.acero, po: F.polvo, estrella: false }, { sh: 0.12, hs: 0, h: 0.3 }); break;
        case 'interrupt': this.pega(x, y, { p: 1, c: C.gold, ar: 0xfff3c4 }, { id, hs: 3 }); this.wave(x, y, 0.3, 1.3, 0.3, C.gold); break;
        case 'fizz': this.pega(x, y, { p: 0, c: F.chispa, estrella: false, ar: false }, { sh: 0 }); break;
        case 'jaque': this.wave(x, y, 0.5, 5, 0.5, C.gold); this.shake = Math.max(this.shake, 0.2); break;
        case 'jaqueHit': this.pega(x, y, { p: e.last ? 2 : 1, c: C.gold, ar: 0xfff3c4, br: F.brasa, po: e.last ? F.polvo : undefined }, { id, sh: e.last ? 0.4 : 0.22, hs: e.last ? 5 : 2 }); this.wave(x, y, 0.4, e.last ? 3.2 : 2, 0.35, C.gold); break;
        case 'kill': {
          const big = e.elite || e.kind === 'dama';
          this.pega(x, y, { p: big ? 2 : 1, c: F.chispa, po: F.polvo, es: F.piedra, br: e.kind === 'brasero' ? F.brasa : undefined, estrella: false, ar: false, k: big ? 1.3 : 1, m: big ? 1 : undefined, mr: 0.9 }, { id, sh: 0, hs: big ? 4 : 2, h: 0.5 });
          break;
        }
        case 'roto': this.pega(x, y, { p: 0, c: C.roto, ar: false }, { id, sh: 0 }); this.wave(x, y, 0.3, 1.4, 0.4, C.roto); break;
        case 'takedown': this.pega(x, y, { p: 2, c: C.gold, ar: 0xfff3c4, po: F.polvo, es: F.piedra, br: F.brasa, m: 1, mr: 1.1 }, { id, sh: 0.25, hs: 5 }); this.wave(x, y, 0.4, 2.8, 0.4, C.gold); break;
        case 'boom': this.pega(x, y, { p: 2, c: 0xff9c4a, ar: 0xffd08a, po: F.humo, es: F.piedra, br: F.brasa, m: 1, mr: 1.3, k: 1.2 }, { sh: 0.25, hs: 3 }); this.wave(x, y, 0.3, (e.r as number) * 1.2, 0.35, C.red); break;
        case 'reflect': this.pega(x, y, { p: 0, c: C.gold }, { sh: 0 }); break;
        case 'bloom': this.pega(x, y, { p: 1, c: 0xff8ab4, po: 0xb06a8e, br: 0xffa6c8, estrella: false }, { id, sh: 0, hs: 0 }); break;
        case 'harden': this.wave(x, y, 0.3, 1.6, 0.5, 0x9aa0aa); this.pega(x, y, { p: 0, c: F.acero, estrella: false, ar: false }, { id, sh: 0 }); break;
        case 'calma': this.wave(x, y, 0.4, 3, 0.6, C.calm); break;
        case 'capture': this.pega(x, y, { p: 2, c: C.gold, ar: 0xfff3c4, po: F.polvo, br: C.gold, k: 1.3 }, { sh: 0.3, hs: 3 }); this.fx.brasas(x, y, 0.8, 8, C.gold, 0.8, 2.2, 1.1); this.wave(x, y, 0.5, 4, 0.6, C.gold); break;
        case 'promo': this.pega(x, y, { p: 2, c: C.gold, ar: 0xfff3c4, br: C.gold, k: 1.6 }, { sh: 0.4, hs: 4 }); this.fx.brasas(x, y, 0.8, 14, C.gold, 1, 2.6, 1.3); this.wave(x, y, 0.5, 7, 0.7, C.gold); break;
        case 'escape': case 'crownLost': this.wave(x, y, 0.4, 2, 0.5, 0x8a8f99); break;
        case 'dead': this.pega(x, y, { p: 2, c: F.sangre, ar: 0xffd9d2, po: F.humo, es: F.hueso, br: F.brasa, k: 1.4, m: 1, mr: 1.2 }, { sh: 0.5, hs: 5 }); break;
        // El Caballo y las contras
        case 'jump': this.fx.polvo(x, y, 0.1, 3, 0.2, F.polvo, 1.3); this.fx.lineas(x, y, 0.9, Math.atan2((e.ty as number) - y, (e.tx as number) - x), 4, 1, 0xe9e4d6, 0.5); break;
        case 'land':
          if (e.void) { this.wave(x, y, 0.3, 1.4, 0.35, 0x8a8f99); this.pega(x, y, { p: 0, c: F.polvo, estrella: false, ar: false, po: F.polvo }, { sh: 0, h: 0.2 }); }
          else { this.pega(x, y, { p: 2, c: F.chispa, ar: 0xfff3c4, po: F.polvo, es: F.piedra, m: 2, mr: 1, dir: this.dirDe(x, y) }, { id, sh: 0.2, hs: 3, h: 0.4 }); this.fx.onda(x, y, 0.3, 1.7, F.polvo, 0.35); }
          break;
        case 'cut': this.pega(x, y, { p: 1, c: C.gold, ar: 0xfff3c4, br: F.brasa, k: 1.2 }, { id, sh: 0.25, hs: 3 }); this.wave(x, y, 0.4, 2.6, 0.4, C.gold); break;
        case 'thorns': this.pega(x, y, { p: 0, c: 0xe2e6ee, estrella: false }, { id, sh: 0 }); this.wave(x, y, 0.3, 1.2, 0.25, C.red); break;
        case 'blink': this.wave(e.x0 as number, e.y0 as number, 0.2, 1.4, 0.4, C.fatuo); this.wave(x, y, 1.4, 0.2, 0.4, C.fatuo); this.pega(e.x0 as number, e.y0 as number, { p: 0, c: C.fatuo, br: C.fatuo }, { sh: 0 }); this.pega(x, y, { p: 0, c: C.fatuo, estrella: false, ar: false }, { sh: 0 }); break;
        case 'slip': this.pega(x, y, { p: 0, c: F.acero, estrella: false, ar: false }, { sh: 0 }); break;
        case 'grab': this.pega(x, y, { p: 0, c: C.white, estrella: false }, { sh: 0 }); break;
        case 'grabMiss': this.pega(x, y, { p: 0, c: F.polvo, estrella: false, ar: false, po: F.polvo }, { sh: 0, h: 0.2 }); break;
        case 'impact': this.pega(x, y, { p: 2, c: C.gold, ar: 0xfff3c4, po: F.polvo, es: F.piedra, br: F.brasa }, { id, sh: 0.3, hs: 3 }); this.wave(x, y, 0.3, 2, 0.35, C.white); break;
        case 'slam': this.pega(x, y, { p: 1, c: F.acero, po: F.polvo, es: F.piedra, m: 2, mr: 0.8 }, { id, sh: 0.15, hs: 2 }); this.fx.onda(x, y, 0.3, 1.3, F.polvo, 0.3); break;
        case 'rip': this.pega(x, y, { p: 2, c: C.gold, ar: 0xfff3c4, br: F.brasa, po: F.polvo }, { id, sh: 0.25, hs: 4 }); this.wave(x, y, 0.4, 2.8, 0.4, C.gold); break;
        case 'tear': this.pega(x, y, { p: 1, c: F.acero, po: F.polvo }, { id, sh: 0, hs: 0 }); this.wave(x, y, 0.3, 1.8, 0.35, C.anchor); break;
        case 'flip': this.wave(x, y, 0.3, 1.8, 0.35, C.white); this.pega(x, y, { p: 1, c: F.acero, po: F.polvo, estrella: false }, { id, sh: 0, hs: 0 }); break;
        case 'frenzy': this.pega(x, y, { p: 2, c: C.fz, ar: 0xffd2a8, br: C.fz, k: 1.2 }, { sh: 0.35, hs: 3 }); this.wave(x, y, 0.4, 3.4, 0.45, C.fz); break;
        case 'swat': case 'swatted': this.pega(x, y, { p: 0, c: F.chispa, estrella: false, ar: false }, { sh: 0 }); break;
        case 'anchored': this.wave(x, y, 0.3, 1.2, 0.3, C.anchor); break;
        // Las contras del Alfil
        case 'feint': this.wave(x, y, 0.3, 1.5, 0.3, C.feint); this.pega(x, y, { p: 0, c: C.feint, estrella: false }, { id, sh: 0 }); break;
        case 'fooled': this.wave(x, y, 0.3, 1.2, 0.3, C.red); break;
        case 'chain': this.wave(x, y, 0.4, 2.2, 0.3, C.red); this.shake = Math.max(this.shake, 0.1); break;
        // F3
        case 'shield': this.pega(x, y, { p: 0, c: F.acero, estrella: false, ar: false }, { id, sh: 0 }); break;
        case 'grabbed': this.pega(x, y, { p: 1, c: C.purple, ar: 0xe0c8ff }, { id, sh: 0.3, hs: 2 }); this.wave(x, y, 0.3, 1.6, 0.35, C.purple); break;
        case 'fire': this.fx.brasas(x, y, 0.3, 6, 0xff8a2c, 0.9, 1.8, 0.9), this.fx.polvo(x, y, 0.4, 2, 0.16, F.humo, 0.6); break;
        case 'burn': this.fx.brasas(x, y, 0.5, 1, 0xff8a2c, 0.3, 1.4, 0.5); break;
        case 'douse': this.wave(x, y, 0.3, 1.6, 0.4, 0x8a8f99); this.fx.polvo(x, y, 0.3, 3, 0.2, 0xb8bcc6, 0.8); break;
        case 'drum': this.wave(x, y, 0.4, e.r as number, 0.5, C.drum); this.shake = Math.max(this.shake, 0.06); break;
        case 'elite': this.wave(x, y, 0.3, 1.8, 0.45, C.gold); break;
        case 'enroqueGot': this.pega(x, y, { p: 2, c: C.gold, ar: 0xfff3c4, br: C.gold }, { sh: 0, hs: 0 }); this.wave(x, y, 0.4, 3, 0.5, C.gold); break;
        case 'castle': this.pega(x, y, { p: 2, c: C.gold, ar: 0xfff3c4, br: C.gold, k: 1.2 }, { sh: 0.3, hs: 2 }); this.wave(x, y, 3, 0.4, 0.5, C.gold); break;
        case 'phase': this.wave(x, y, 0.5, 6, 0.6, C.white); this.pega(x, y, { p: 2, c: F.acero, ar: 0xffffff, po: F.polvo, es: F.piedra, k: 1.8, m: 2, mr: 1.4 }, { sh: 0.35, hs: 4 }); break;
        case 'slamDama': this.pega(x, y, { p: 2, c: F.acero, ar: 0xffffff, po: F.polvo, es: F.piedra, k: 1.6, m: 2, mr: 1.5 }, { sh: 0.3, hs: 5, h: 0.5 }); this.fx.onda(x, y, 0.5, 3.4, F.polvo, 0.4); break;
        case 'resign': this.wave(x, y, 0.5, 9, 0.9, C.gold); this.pega(x, y, { p: 2, c: C.gold, ar: 0xfff3c4, br: C.gold, k: 2 }, { sh: 0.45, hs: 5 }); this.fx.brasas(x, y, 0.8, 20, C.gold, 1.4, 3, 1.4); break;
      }
    }
  }

  // La cámara fija (azimut az, elevación el, a D metros de `tg`). Con `sacude`, la imagen se corre sin girar con el sacudón: dos senos de
  // frecuencia distinta por eje (83 y 51 Hz en x; 71 y 39 en y; los de la receta de la skill) por la amplitud `shake`, nunca ruido por
  // cuadro (que tiembla en vez de sacudir). El reloj del sacudón no se detiene en el hitstop. `shake` = metros de imagen ÷ 0,5.
  private camara(el: number, az: number, D: number, tg: THREE.Vector3, sacude: boolean, dt = 0) {
    this.tSh += dt;
    const a = sacude ? this.shake * 0.5 : 0, w = this.tSh * Math.PI * 2;
    const ox = a < 0.002 ? 0 : a * (0.6 * Math.sin(w * 83) + 0.4 * Math.sin(w * 51 + 1.3)), oy = a < 0.002 ? 0 : a * (0.6 * Math.sin(w * 71 + 0.7) + 0.4 * Math.sin(w * 39 + 2.1));
    const cE = Math.cos(el), sE = Math.sin(el), cA = Math.cos(az), sA = Math.sin(az);
    const px = ox * cA - oy * sE * sA, py = oy * cE, pz = -ox * sA - oy * sE * cA; // derecha y arriba de la cámara, en el mundo
    this.cam.position.set(tg.x + D * cE * sA + px, D * sE + py, tg.z + D * cE * cA + pz);
    this.cam.lookAt(tg.x + px, tg.y + py, tg.z + pz);
    this.cam.updateMatrixWorld();
  }

  sync(s: State, c: Cfg, dt: number) {
    if (this.tele) return this.syncTele(c, dt);
    if (this.gal) return this.syncGal(s, dt);
    const t = s.t, p = s.hero;
    this.decals.begin(), this.fx.inicioSombras();
    this.hx = p.x, this.hy = p.y;
    const dtp = this.hsT > 0 ? 0 : dt; // hitstop visual: las partículas esperan unos cuadros (el reloj de la sim ni se entera)
    this.hsT = Math.max(0, this.hsT - dt);
    // Cámara que sigue al héroe con un poco de adelanto
    const tx = Math.max(3, Math.min(W - 3, p.x + p.vx * 0.15)), tz = Math.max(3, Math.min(H - 3, p.y + p.vy * 0.15));
    const k = 1 - Math.exp(-6 * dt);
    if (this.fixedTarget) this.target.copy(this.fixedTarget);
    else this.target.x = lerp(this.target.x, tx, k), this.target.z = lerp(this.target.z, tz, k);
    const el = this.elev * Math.PI / 180, az = this.az * Math.PI / 180, D = 40;
    this.shake *= Math.exp(-9 * dt);
    this.camara(el, az, D, this.target, true, dt);

    // Héroe
    const e = t - p.actT, CB = p.cls === 'caballo', fz = CB && frenzied(s), hh = CB ? heroHeight(s, c) : 0;
    this.alfil.visible = !CB, this.caballo.visible = CB;
    this.hero.position.set(p.x, hh, p.y);
    this.hero.rotation.y = -ang(p.fx, p.fy);
    const inv = t < p.invT && p.act !== A.DIAG && p.act !== A.ULT && p.act !== A.QTE && p.act !== A.TAKE && p.act !== A.COUNTER && p.act !== A.JUMP && p.act !== A.ROAR;
    this.hero.visible = (!(inv && Math.floor(t / 4) % 2 === 0) || s.over === 'dead') && !this.elencoOn;
    // Sombra de contacto blanda: ancla al héroe al piso y, al achicarse y aclararse con la altura, ayuda a leer el salto del Caballo
    if (this.hero.visible) this.fx.sombra(p.x, p.y, 0.62 * (1 - Math.min(0.5, hh * 0.2)), 0.36 * (1 - Math.min(0.7, hh * 0.28)));
    this.heroBody.emissive.setHex(p.act === A.COUNTER || p.act === A.TAKE || p.act === A.ULT ? C.gold : p.act === A.QTE || p.act === A.DIAG ? C.calm : p.act === A.HURT ? C.red : fz || p.act === A.ROAR ? C.fz : 0x000000);
    this.heroBody.emissiveIntensity = p.act === A.HURT ? 0.6 : fz ? 0.35 + 0.2 * Math.sin(t / 3) : 0.4;
    this.hero.scale.set(1, p.act === A.GUARD ? 0.92 : p.act === A.HOLD ? 0.94 : 1, 1);
    if (CB) {
      // La marca de dónde cae (la sombra del vuelo ahora es la de contacto, de arriba)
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
        ST.modelo?.(this, f.kind, v.g, v.body);
        bindParts(v, f.kind);
        (v as FoeView & { kind?: Kind }).kind = f.kind;
        v.born = t;
        this.foes.set(f.id, v);
        this.root.add(v.g);
      }
      this.drawFoe(s, c, f, v, dt);
      if (this.elencoOn) v.g.visible = false;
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

    this.fx.paso(dtp);
    this.decals.end();
    if (this.elencoOn) for (const m of this.decals.items) m.visible = false;
    this.animSala?.update?.(t, dt);
    ST.cuadro?.(this, s, dt);
  }

  private ball(i: number) {
    let b = this.balls[i];
    if (!b) { b = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: C.white })); this.balls.push(b); this.root.add(b); }
    b.visible = true;
    return b;
  }

  // Líneas de velocidad de la embestida (el Sabueso, la Dama) y del vuelo de una pieza lanzada: una por pieza y cada 2 cuadros de la sim,
  // finas, a media altura y de vida corta; quedan detrás del movimiento y no tapan el calco del piso.
  private embestida(s: State, f: Foe, v: FoeView, lunge: boolean) {
    const dama = f.kind === 'dama' && (f.wn === 1 || f.wn === 2);
    if (!(f.st === 'thrown' || (f.st === 'act' && (lunge || dama))) || s.t % 2 || v.ll === s.t) return;
    v.ll = s.t;
    this.fx.lineas(f.x, f.y, 0.7, f.st === 'thrown' ? Math.atan2(f.vy, f.vx) : ang(f.dx, f.dy), dama ? 2 : 1, dama ? 1.8 : 1.1, 0xe9e4d6, Math.max(0.35, f.r * 0.9));
  }

  private drawFoe(s: State, c: Cfg, f: Foe, v: FoeView, dt: number) {
    const t = s.t, d = KINDS[f.kind], el = t - f.stT;
    // La pose de anticipación (anim.ts): sale solo de f.st, el y los tiempos del ataque, sin estado propio. Mueve el cuerpo
    // (a lo sumo FWD_MAX) y sus partes, pero NO f.x/f.y: el calco del piso y la hitbox son los de la sim.
    const P = animFoe(this.pose, f.kind, f.st, el, f.wn, f.st === 'wind' || f.st === 'act' || f.st === 'rec' ? tiempos(c, f) : T0, f.id, f.strafe,
      { calm: t < f.inv, blinkAgo: f.kind === 'fatuo' ? t - (f.blinkT - sec(c.BLINK_CD)) : undefined });
    // Hitstop visual: mientras `v.hs` > 0 el cuerpo de la víctima se queda como estaba (su pose, sus partes); lo demás (el destello, los
    // calcos del piso, la sim) sigue su camino, así que nada de lo que avisa se retrasa
    const frozen = (v.hs ?? 0) > 0, big = f.elite ? f.r / d.r : 1; // el élite, más grande
    let sc = 1;
    if (!frozen) {
      const carried = f.st === 'held' || f.st === 'thrown';
      v.g.position.set(f.x + f.dx * P.fwd - f.dy * P.side, P.up + d.r * 0.7 * Math.abs(Math.sin(P.lean)), f.y + f.dy * P.fwd + f.dx * P.side); // la inclinación no hunde los pies
      v.g.rotation.set(carried ? 0 : P.roll, -ang(f.dx, f.dy) + P.spin, carried ? 0 : P.lean, carried ? 'XYZ' : 'YXZ');
      // En las manos del Caballo va en alto; lanzada, gira en el aire
      if (f.st === 'held') v.g.position.y = 1.35 + 0.05 * Math.sin(t / 4), v.g.rotation.x = 0.5;
      if (f.st === 'thrown') v.g.position.y = 0.7, v.g.rotation.x = el * 0.5;
      if (f.kind === 'enjambre') v.g.position.y += 0.08 * Math.sin(t / 5 + f.id);
      if (tieneAnim(f.kind)) { // las sub-partes (el arma, la cúpula, los brazos…): su reposo más la pose, más lo ambiental de siempre
        const tp = P.top;
        if (f.kind === 'fatuo') tp.y += 0.12 * Math.sin(t / 9 + f.id);
        else if (f.kind === 'enjambre') tp.y += 0.04 * Math.sin(t * 1.7 + f.id * 2);
        else if (f.kind === 'brasero' && f.st !== 'wind') tp.y += 0.02 * Math.sin(t / 6 + f.id);
        if (f.kind === 'caparazon' && v.sm && v.tb) { // la cúpula se levanta abierta (la lógica de abierto/cerrado de siempre)
          const open = f.st === 'open' || f.st === 'roto', k = Math.min(1, dt * 14);
          v.sm.y = lerp(v.sm.y, open ? 0.85 : 0.3, k), v.sm.rz = lerp(v.sm.rz, open ? 0.5 : 0, k);
          v.tb.py = v.sm.y, v.tb.rz = v.sm.rz;
        }
        if (v.top && v.tb) putPart(v.top, v.tb, tp);
        if (v.top2 && v.tb2) putPart(v.top2, v.tb2, P.top2);
      }
      // Aparece creciendo; muere hundiéndose
      if (f.st === 'spawn') sc = Math.min(1, el / 18);
      if (f.st === 'dead') { sc = Math.max(0.01, 1 - el / 40); v.g.position.y = -el / 60; }
      // el temblor de la pausa de golpe: dos senos por eje (no ruido por cuadro, que tiembla en vez de sacudir)
      if (t < f.stopT) v.g.position.x += 0.045 * Math.sin(t * 2.9 + f.id) + 0.025 * Math.sin(t * 1.7), v.g.position.z += 0.04 * Math.sin(t * 2.3 + f.id * 2);
      v.bs = [sc * big * P.sx, sc * big * P.sy, sc * big * P.sz];
    }
    // El aplastamiento del golpe (1 → 0): ancho y bajo, y vuelve; se sostiene mientras dura el hitstop
    const sq = v.sq ?? 0;
    if (v.bs) v.g.scale.set(v.bs[0] * (1 + 0.1 * sq), v.bs[1] * (1 - 0.14 * sq), v.bs[2] * (1 + 0.1 * sq));
    if (frozen) v.hs = Math.max(0, (v.hs ?? 0) - dt); else if (sq > 0) v.sq = Math.max(0, sq - dt * 7);
    if (this.hsT <= 0) this.tells(s, c, f, v, el, dt), this.embestida(s, f, v, d.lunge !== undefined);
    // Sombra de contacto blanda: más chica y tenue con la altura (lo cargado, lo lanzado, lo que flota); no usa colores de señal
    if (f.st !== 'dead' && !this.elencoOn) { const hg = Math.max(0, v.g.position.y), k = Math.min(1, sc); this.fx.sombra(f.x, f.y, d.r * big * 1.25 * k * (1 - Math.min(0.5, hg * 0.2)), 0.3 * (1 - Math.min(0.7, hg * 0.3))); }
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
    if (f.kind === 'caparazon' && v.top) v.body[1].color.setHex(f.armor < 0.1 ? 0x30363d : 0x4a525c); // más dura, más oscura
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

  // ---- Vitrina de la telegrafía (escena 11 de tools/arte-shots.cjs): una grilla con el drawFoe REAL (la misma pose, los mismos
  // calcos del piso y los mismos tells) para revisar «anticipa → golpea → recobra» sin esperar a que la sim lo dé. Filas = una pieza
  // (y su aviso `wn`), columnas = reposo / aviso 33 % / 66 % / 100 % (el último cuadro) / golpe / recobro. Cada celda es un Foe
  // sintético en un State de descarte con su estado y sus cuadros congelados; la cámara va de perfil (az 0). View.telegrafia(c, null) sale.
  tele: { s: State, c: Cfg, cells: TeleCell[][], dec: Decals, views: Map<number, FoeView>, n: number, rowh: number, horizon: number, az: number, fixed: THREE.Vector3 | null } | null = null;
  static TELE_COLS = ['reposo', 'aviso 33 %', 'aviso 66 %', 'aviso 100 %', 'golpe', 'recobro'];
  static TELE_COLW = 3.7;
  teleXY(r: number, k: number): [number, number] { const T = this.tele; return [W / 2 + (k - 2.5) * View.TELE_COLW, H / 2 + (r - ((T?.n ?? 1) - 1) / 2) * (T?.rowh ?? 3.3)]; }
  // rowh: la separación de las filas (m); las piezas de calco grande (la Dama) piden más. El anillo del Tambor (7 m de radio) se reduce a 1,7 m
  telegrafia(c: Cfg, filas: { kind: Kind, wn?: number }[] | null, rowh = 3.3) {
    const T = this.tele;
    if (T) { // salir: se devuelve todo como estaba
      for (const v of T.views.values()) disposeModel(this.root, v.g);
      for (const m of T.dec.items) this.root.remove(m), m.material.dispose();
      for (const g of T.dec.geos.values()) g.dispose();
      this.tele = null, this.az = T.az, this.fixedTarget = T.fixed;
      this.root.traverse(o => { if (o.userData.pilar) o.visible = !this.elencoOn; });
      for (const v of this.foes.values()) v.g.visible = !this.elencoOn;
    }
    if (!filas) return;
    c = { ...c, DRUM_R: Math.min(c.DRUM_R, 1.7) };
    const ts = newState(c, { seed: 1, room: 1 });
    ts.hero.x = ts.hero.y = -50; // lejos: nadie le mira
    let horizon = 1;
    const cells: TeleCell[][] = filas.map((fr, r) => View.TELE_COLS.map((_, k) => {
      const x0 = W / 2 + (k - 2.5) * View.TELE_COLW, y = H / 2 + (r - (filas.length - 1) / 2) * rowh;
      const kind = fr.kind, wn = fr.wn ?? 0, d = KINDS[kind];
      // las piezas de calco largo (el Sabueso, la embestida de la Dama, el tiro) se corren a la izquierda de su celda
      const largo = d.lunge ? d.lunge.len : kind === 'dama' && (wn === 1 || wn === 2) ? 3.4 : d.shot ? 3 : 0;
      const f = spawnFoe(ts, c, kind, x0 - Math.min(2, largo * 0.45), y);
      f.dx = 1, f.dy = 0, f.wn = wn, f.strafe = 1, f.tx = f.x + 3.4, f.ty = f.y, f.cd = 1e9;
      const T0 = tiempos(c, f), ranged = !d.melee && !d.lunge, ro = k === 5 ? Math.round(T0.rf * (ranged ? 0.25 : 0.55)) : 0;
      // en qué cuadro de la línea de tiempo (aviso → golpe → recobro) cae esta columna
      const total = k === 0 ? 0 : k === 1 ? Math.round(T0.wf * 0.33) : k === 2 ? Math.round(T0.wf * 0.66) : k === 3 ? T0.wf - 1 : k === 4 ? T0.wf + 1
        : T0.wf + (ranged ? 0 : T0.af) + (kind === 'caparazon' ? 8 : ro);
      horizon = Math.max(horizon, total + 1);
      return { f, st: 'move' as St, el: 0, wf: T0.wf, af: T0.af, rf: T0.rf, ranged, total, rest: k === 0, cap: kind === 'caparazon' };
    }));
    ts.ev.length = 0;
    this.tele = { s: ts, c, cells, dec: new Decals(this.root), views: new Map(), n: filas.length, rowh, horizon, az: this.az, fixed: this.fixedTarget };
    this.az = 0;
    this.rn = 12345;
    // fuera todo lo del juego real
    this.root.traverse(o => { if (o.userData.pilar) o.visible = false; });
    for (const v of this.foes.values()) v.g.visible = false;
    for (const m of this.decals.items) m.visible = false;
    for (const b of this.balls) b.visible = false;
    this.hero.visible = false, this.crown.visible = false;
  }
  private syncTele(c: Cfg, dt: number) {
    const T = this.tele!, ts = T.s;
    if (ts.t < T.horizon) ts.t = Math.min(T.horizon, ts.t + Math.max(1, Math.round(dt * HZ))); // al llegar al horizonte, todo queda en su cuadro
    const el = this.elev * Math.PI / 180, az = this.az * Math.PI / 180, D = 40, tg = this.fixedTarget ?? this.target;
    this.camara(el, az, D, tg, false);
    this.fx.inicioSombras();
    const real = this.decals;
    this.decals = T.dec, T.dec.begin();
    for (const row of T.cells) for (const cell of row) {
      const f = cell.f;
      let v = T.views.get(f.id);
      if (!v) {
        v = foeModel(f.kind);
        ST.modelo?.(this, f.kind, v.g, v.body);
        bindParts(v, f.kind);
        T.views.set(f.id, v), this.root.add(v.g);
      }
      // Cada celda corre su línea de tiempo y llega a su cuadro justo en el horizonte: así los tells salieron como en el juego
      const tl = cell.total - (T.horizon - ts.t);
      if (cell.rest || tl < 0) cell.st = 'move', cell.el = 0;
      else if (tl < cell.wf) cell.st = 'wind', cell.el = tl;
      else if (cell.ranged) cell.st = 'rec', cell.el = tl - cell.wf;
      else if (tl < cell.wf + cell.af) cell.st = 'act', cell.el = tl - cell.wf;
      else cell.st = cell.cap ? 'open' : 'rec', cell.el = tl - cell.wf - cell.af;
      f.st = cell.st, f.stT = ts.t - cell.el;
      this.drawFoe(ts, T.c, f, v, dt);
    }
    T.dec.end();
    this.decals = real;
    this.fx.paso(dt);
    this.animSala?.update?.(ts.t, dt);
    ST.cuadro?.(this, ts, dt);
  }

  // ---- Galería de impactos (escena 12 de tools/arte-shots.cjs): una grilla con CADA receta de onEvents disparada de verdad (el mismo
  // código del juego, con los mismos eventos) en su casilla, mostrada a un instante dado después del disparo (nacimiento, pico, final).
  // Cámara de perfil (az 0: las filas quedan horizontales), sin héroe ni piezas y sin hitstop (así la línea de tiempo se ve entera; los
  // cuadros de hitstop de cada receta salen en la etiqueta). Todo con el LCG de Fx sembrado por casilla: sale igual cada vez.
  // galeriaFx(t) dispara todo de nuevo y avanza t segundos; galeriaFx(null) sale y deja el juego como estaba.
  static GALERIA_COLS = 7;
  static GALERIA: [string, (x: number, y: number) => Record<string, unknown>, string][] = [
    ['hit', () => ({ dmg: 10, src: 'golpe', armor: false }), 'hit liviano'], ['hit', () => ({ dmg: 18, src: 'golpe', armor: false }), 'hit medio'],
    ['hit', () => ({ dmg: 30, src: 'reflejo', armor: false }), 'hit pesado'], ['hit', () => ({ dmg: 6, src: 'golpe', armor: true }), 'hit blindado'],
    ['clang', () => ({}), 'clang'], ['block', () => ({ dmg: 0 }), 'block'], ['parry', () => ({}), 'parry'],
    ['hurt', () => ({ dmg: 10 }), 'hurt'], ['hurt', () => ({ dmg: 30 }), 'hurt grande'],
    ['counter', () => ({ kind: 'contra', dx: 1, dy: 0 }), 'contra'], ['counter', () => ({ kind: 'desvio', dx: 1, dy: 0 }), 'desvío'],
    ['diagCut', () => ({}), 'diagCut'], ['shove', () => ({ r: 2 }), 'shove'], ['interrupt', () => ({}), 'interrupt'],
    ['jaqueHit', () => ({ last: false }), 'jaqueHit'], ['jaqueHit', () => ({ last: true }), 'jaqueHit último'],
    ['kill', () => ({ kind: 'peon' }), 'kill'], ['kill', () => ({ kind: 'dama' }), 'kill jefe'],
    ['takedown', () => ({}), 'takedown'], ['cut', () => ({}), 'cut'], ['rip', () => ({}), 'rip'],
    ['boom', () => ({ r: 1.6 }), 'boom'], ['impact', () => ({}), 'impact'], ['slam', () => ({}), 'slam'],
    ['land', () => ({ id: 1 }), 'land (pisotón)'], ['slamDama', () => ({}), 'slamDama'],
    ['jump', (x, y) => ({ tx: x + 3, ty: y }), 'jump'], ['diag', (x, y) => ({ x0: x - 1, y0: y, x1: x + 2, y1: y }), 'diag'],
    ['capture', () => ({}), 'capture'], ['promo', () => ({}), 'promo'], ['dead', () => ({}), 'dead'], ['frenzy', () => ({}), 'frenzy'],
    ['_embestida', () => ({}), 'embestida'], ['fire', () => ({ r: 1 }), 'fire'], ['_sombra', () => ({}), 'sombras (alt. 0, 1,2, 2,4)'],
  ];
  gal: { az: number, fixed: THREE.Vector3 | null } | null = null;
  galeriaXY(i: number): [number, number] { return [1.7 + (i % View.GALERIA_COLS) * (W - 3.4) / (View.GALERIA_COLS - 1), 1.9 + Math.floor(i / View.GALERIA_COLS) * 3.05]; }
  galeriaFx(t: number | null) {
    const G = this.gal;
    if (t === null) {
      if (!G) return;
      this.az = G.az, this.fixedTarget = G.fixed, this.gal = null;
      this.root.traverse(o => { if (o.userData.pilar) o.visible = !this.elencoOn; });
      for (const v of this.foes.values()) v.g.visible = !this.elencoOn;
      this.hero.visible = !this.elencoOn;
      this.fx.limpiar(), this.fx.galeria(false), this.shake = 0, this.hsT = 0;
      return;
    }
    if (!G) {
      this.gal = { az: this.az, fixed: this.fixedTarget };
      this.az = 0, this.fixedTarget = new THREE.Vector3(W / 2, 0, H / 2 + 0.3);
      this.root.traverse(o => { if (o.userData.pilar) o.visible = false; });
      for (const v of this.foes.values()) v.g.visible = false;
      for (const m of this.decals.items) m.visible = false;
      for (const b of this.balls) b.visible = false;
      this.hero.visible = false, this.crown.visible = false;
    }
    this.fx.limpiar(), this.fx.galeria(true), this.shake = 0, this.hsT = 0; // las 35 recetas juntas pasan de los topes del juego
    View.GALERIA.forEach(([k, e, ], i) => {
      const [x, y] = this.galeriaXY(i);
      this.fx.seed(100 + i), this.hx = x - 1.6, this.hy = y;
      if (k === '_embestida') this.fx.lineas(x + 0.9, y, 0.7, 0, 3, 1.5, 0xe9e4d6, 0.8), this.fx.polvo(x - 0.6, y, 0.1, 3, 0.2, 0x9a8f7e, 1.2, -1.5, 0);
      else if (k === '_sombra') { /* se piden en cada cuadro: syncGal */ }
      else this.onEvents([{ k, x, y, ...e(x, y) } as Ev]);
    });
    this.shake = 0, this.hsT = 0;
    if (t > 0) this.fx.paso(t);
  }
  private syncGal(s: State, dt: number) {
    const el = this.elev * Math.PI / 180, az = this.az * Math.PI / 180, tg = this.fixedTarget ?? this.target;
    this.camara(el, az, 40, tg, false);
    this.fx.inicioSombras();
    const i = View.GALERIA.findIndex(g => g[0] === '_sombra'), [x, y] = this.galeriaXY(i);
    [0, 1.2, 2.4].forEach((hh, j) => this.fx.sombra(x - 1 + j, y, 0.62 * (1 - Math.min(0.5, hh * 0.2)), 0.36 * (1 - Math.min(0.7, hh * 0.28))));
    this.fx.paso(dt);
    this.animSala?.update?.(s.t, dt);
    ST.cuadro?.(this, s, dt);
  }

  // Vitrina para comparar estilos (__blunder.elenco()): todas las piezas y las dos clases en 3 filas, sin la sim.
  // Los pilares (`userData.pilar = true`, también en las salas de los estilos) se esconden; elenco(false) lo deshace.
  elenco(on = true) {
    if (this.elencoG) this.root.remove(this.elencoG), this.elencoG = null;
    this.root.traverse(o => { if (o.userData.pilar) o.visible = !on; });
    this.elencoOn = on;
    if (!on) { this.fixedTarget = null; return; }
    const kinds = Object.keys(KINDS) as Kind[];
    const g = new THREE.Group();
    g.position.set(W / 2, 0, H / 2), g.rotation.y = Math.PI / 4; // las filas quedan horizontales en la pantalla
    const place = (o: THREE.Object3D, i: number) => { const [x, z] = View.ELENCO_XY(i); o.position.set(x, 0, z); o.rotation.y = -Math.PI / 4; g.add(o); };
    let i = 0;
    for (const id of ['alfil', 'caballo'] as const) {
      const src = id === 'alfil' ? this.alfil : this.caballo, o = src.clone(true); o.visible = true; place(o, i++);
    }
    for (const k of kinds) { const v = foeModel(k); ST.modelo?.(this, k, v.g, v.body); place(v.g, i++); }
    this.root.add(g);
    this.elencoG = g;
    this.fixedTarget = new THREE.Vector3(W / 2, 0, H / 2 + 0.2);
  }
  elencoG: THREE.Group | null = null;
  static ELENCO_COLS = 7;
  // Posición local (x, z) del i-ésimo del elenco en su grilla, y centro de la fila r en el mundo (para encuadrar)
  static ELENCO_XY(i: number): [number, number] { const c = View.ELENCO_COLS; return [(i % c - (c - 1) / 2) * 2.5, (Math.floor(i / c) - 1) * 2.9]; }
  elencoFila(r: number): [number, number] { const lz = (r - 1) * 2.9, k = Math.SQRT1_2; return [W / 2 + lz * k, H / 2 + lz * k]; }
  elencoOn = false;

  render() { if (ST.dibujar) ST.dibujar(this); else this.renderer.render(this.scene, this.cam); }
}
