// Efectos de impacto de BLUNDER!: la receta de «VFX y peso de los golpes» de la skill arte-2d-gran-produccion llevada a Three.js
// y al presupuesto del teléfono. Lo que se ve son FORMAS DIBUJADAS que aparecen de golpe y se erosionan (no brillos difusos que
// se desvanecen): chispas en aguja con la punta clara, bocanadas de polvo con borde de tinta y lado en sombra que se inflan y se
// comen por el borde, escombros angulosos que rebotan y se asientan, estrellas de cuatro puntas, brasas que suben, líneas de
// velocidad y aros. Todo dibujado por shader sobre cuadrados instanciados:
//   · AIRE  — un solo InstancedMesh (1 llamada de dibujo), tope MAX_VIVAS partículas vivas. Cada tipo es una función del fragment
//     shader (`tipo` por instancia); mezcla premultiplicada: lo «aditivo» (brasas) sale con alfa 0. Geometría y material únicos.
//   · SUELO — otro InstancedMesh (1 llamada, tope MAX_SUELO) DEBAJO de los calcos de aviso (renderOrder 1 < 2): sombras de contacto
//     blandas bajo las piezas y el héroe, y manchas oscuras / grietas de los golpes pesados que se apagan. Todo oscuro y tenue: nunca
//     un color de señal, y los calcos del piso quedan encima, enteros.
// Solo dibuja. No toca la sim. Sin Math.random: un LCG propio, así la galería (escena 12) sale igual cada vez.
import * as THREE from 'three';

export const MAX_VIVAS = 160;   // partículas del aire vivas a la vez (Fx.tope; solo la galería de la escena 12 lo sube, hasta RESERVA)
const RESERVA = 1600;
export const MAX_SUELO = 40;    // sombras de contacto + manchas del piso (las manchas, a lo sumo MAX_MANCHAS)
const MAX_MANCHAS = 8;

// Los tipos de partícula (los distingue el fragment shader)
export const TIPO = { CHISPA: 0, POLVO: 1, ESCOMBRO: 2, ESTRELLA: 3, BRASA: 4, LINEA: 5, ARO: 6, ONDA: 7 } as const;
export type Tipo = typeof TIPO[keyof typeof TIPO];
export type Peso = 0 | 1 | 2; // liviano, medio, pesado

// Una partícula del aire. x, y = plano de la sim (m); z = altura. g > 0 cae, g < 0 sube. `mesh` solo existe por compatibilidad con
// main.ts (begin() apaga el pool con `p.life = 0; p.mesh.visible = false`): con life = 0 la partícula ya está muerta.
export class Parte {
  k: Tipo = 0; x = 0; y = 0; z = 0; vx = 0; vy = 0; vz = 0;
  life = 0; max = 1; s0 = 0.1; s1 = 0.1; asp = 1; drag = 0; g = 14;
  r = 1; gr = 1; b = 1; seed = 0; rot = 0; vr = 0; rb = 0; quieta = false;
  mesh = { visible: false };
}
type Sombra = { x: number, y: number, r: number, a: number };
type Marca = { k: 1 | 2, x: number, y: number, rad: number, life: number, max: number, seed: number, a: number, vivo: boolean };

const quadGeo = () => {
  const p = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry();
  g.index = p.index, g.setAttribute('position', p.getAttribute('position'));
  return g;
};

// Ruido (hash + valor) compartido por los dos fragment shaders
const RUIDO = /* glsl */`
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);
}`;

// ---- AIRE ----
// a0 = (x, altura, z, radio) · a1 = (vx, vh, vz, tipo) · a2 = (r, g, b, edad 0..1) · a3 = (semilla, giro, aspecto, aditivo)
const VS_AIRE = /* glsl */`
attribute vec4 a0; attribute vec4 a1; attribute vec4 a2; attribute vec4 a3;
varying vec2 vQ; varying vec4 vA; varying vec4 vB; varying vec3 vC;
void main() {
  float tipo = a1.w, R = a0.w, asp = a3.z;
  vec2 q = position.xy * 2.0;
  vec4 mv = modelViewMatrix * vec4(a0.xyz, 1.0);
  if (tipo > 6.5) {                                   // onda: tendida en el piso
    mv = modelViewMatrix * vec4(a0.x + q.x * R, a0.y, a0.z + q.y * R, 1.0);
  } else if (tipo < 0.5 || (tipo > 4.5 && tipo < 5.5)) { // chispa y línea: estiradas según su velocidad EN PANTALLA
    vec2 d = (viewMatrix * vec4(a1.xyz, 0.0)).xy;
    float l = length(d);
    d = l > 1e-4 ? d / l : vec2(1.0, 0.0);
    mv.xy += d * (q.x * R * asp) + vec2(-d.y, d.x) * (q.y * R);
    mv.z += R * 0.9;                                  // un poco hacia la cámara: no se hunde en el piso
  } else {                                            // el resto: de frente a la cámara
    mv.xy += q * R;
    mv.z += R * 0.9;
  }
  vQ = q; vA = vec4(tipo, a2.w, a3.x, a3.w); vB = vec4(a3.y, asp, R, 0.0); vC = a2.xyz;
  gl_Position = projectionMatrix * mv;
}`;
const FS_AIRE = /* glsl */`
varying vec2 vQ; varying vec4 vA; varying vec4 vB; varying vec3 vC;
uniform float uT;
${RUIDO}
void main() {
  float tipo = vA.x, edad = vA.y, sem = vA.z;
  vec2 q = vQ;
  vec3 col = vC;
  float a = 0.0;
  if (tipo < 0.5) {
    // CHISPA: aguja con la punta clara (x = 1); se come desde la cola
    float t = q.x * 0.5 + 0.5;
    float hw = mix(0.2, 1.0, smoothstep(0.0, 0.8, t)) * (1.0 - 0.75 * smoothstep(0.86, 1.0, t));
    a = (1.0 - smoothstep(hw - 0.25, hw, abs(q.y))) * step(edad * 0.95, t);
    col = mix(col, vec3(1.0, 0.97, 0.86), smoothstep(0.58, 0.9, t));
  } else if (tipo < 1.5) {
    // POLVO: bocanada con borde de tinta y el lado de abajo a la derecha en sombra; se erosiona con ruido
    float r = length(q);
    float n = vn(q * 2.6 + sem * 13.0);
    float d = (1.0 - r) + (n - 0.5) * 0.6 - edad * 1.05 + 0.1;
    a = smoothstep(0.0, 0.05, d);
    float tinta = 1.0 - smoothstep(0.0, 0.14, d);
    float sombra = smoothstep(-0.3, 0.6, dot(q, vec2(0.55, -0.83)));
    col = mix(mix(col * 1.14 + 0.03, col * 0.6, sombra), vec3(0.04, 0.036, 0.05), tinta);
  } else if (tipo < 2.5) {
    // ESCOMBRO: polígono anguloso de cinco lados, con tinta y cada cara con su luz (la luz viene de arriba a la izquierda)
    float cr = cos(vB.x), sr = sin(vB.x);
    vec2 p = vec2(cr * q.x + sr * q.y, -sr * q.x + cr * q.y);
    float d = -2.0; vec2 nb = vec2(1.0, 0.0);
    for (int i = 0; i < 5; i++) {
      float fi = float(i);
      float an = fi * 1.2566 + (h21(vec2(fi, sem)) - 0.5) * 0.9;
      float hh = 0.5 + 0.38 * h21(vec2(sem, fi + 3.0));
      vec2 nn = vec2(cos(an), sin(an));
      float dd = dot(p, nn) - hh;
      if (dd > d) { d = dd; nb = nn; }
    }
    a = 1.0 - smoothstep(-0.03, 0.03, d);
    vec2 ns = vec2(cr * nb.x - sr * nb.y, sr * nb.x + cr * nb.y);   // la normal de esa cara, ya en pantalla
    float luz = dot(ns, vec2(-0.6, 0.8));
    col = mix(col * (0.62 + 0.78 * smoothstep(-0.7, 0.8, luz)), vec3(0.05, 0.045, 0.055), smoothstep(-0.22, -0.06, d));
  } else if (tipo < 3.5) {
    // ESTRELLA de cuatro puntas: núcleo blanco, puntas del color del golpe; las puntas se acortan al erosionarse
    float cr = cos(vB.x), sr = sin(vB.x);
    vec2 p = vec2(cr * q.x + sr * q.y, -sr * q.x + cr * q.y);
    float r = length(p), an = atan(p.y, p.x);
    float k = pow(abs(cos(an * 2.0)), 16.0);
    float len = (0.17 + 0.83 * k) * (1.0 - edad * 0.85);
    a = 1.0 - smoothstep(-0.03, 0.04, r - len);
    col = mix(vec3(1.0, 0.98, 0.9), col, smoothstep(0.12, 0.65, r));
  } else if (tipo < 4.5) {
    // BRASA: núcleo duro y un halo que titila (aditivo: sale con alfa 0)
    float r = length(q);
    float fl = 0.72 + 0.28 * sin(uT * 26.0 + sem * 40.0);
    float core = 1.0 - smoothstep(0.28, 0.42, r);
    float halo = 1.0 - smoothstep(0.0, 1.0, r); halo = halo * halo * 0.55 * fl;
    a = max(core, halo);
    col = mix(col * fl, vec3(1.0, 0.92, 0.72), core * 0.55);
  } else if (tipo < 5.5) {
    // LÍNEA DE VELOCIDAD: trazo fino que se afloja hacia el lado del objeto y se come desde ahí
    float t = q.x * 0.5 + 0.5;
    float hw = 0.07 + 0.2 * smoothstep(0.0, 0.7, t);
    a = (1.0 - smoothstep(hw - 0.1, hw, abs(q.y))) * smoothstep(0.0, 0.6, t) * step(edad * 0.9, t) * 0.9;
  } else {
    // ARO (de frente, grueso al nacer y fino al irse) y ONDA (tendida en el piso: trazo fino de ancho en metros, que se apaga y se
    // erosiona; no tapa el piso, solo lo subraya). Los dos se comen a trozos con ruido.
    float r = length(q), R = max(vB.z, 0.05);
    float onda = step(6.5, tipo);
    float w = onda > 0.5 ? (0.03 + 0.016 * R) * (1.0 - 0.5 * edad) / R : mix(0.085, 0.02, edad);
    float e = onda > 0.5 ? 0.014 / R : 0.035;
    float d = abs(r - (1.0 - w)) - w;
    float n = vn(vec2(atan(q.y, q.x) * 2.2 + 3.0, sem * 9.0));
    a = (1.0 - smoothstep(-e, e, d)) * step(edad * 1.05 - 0.12, n);
    if (onda > 0.5) a *= 0.9 * (1.0 - 0.7 * edad);
  }
  if (a < 0.004) discard;
  gl_FragColor = vec4(col * a, a * (1.0 - vA.w));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// ---- SUELO ----
// b0 = (x, z, radio, tipo) · b1 = (r, g, b, alfa) · b2 = (edad, semilla, altura, 0)
const VS_SUELO = /* glsl */`
attribute vec4 b0; attribute vec4 b1; attribute vec4 b2;
varying vec2 vQ; varying vec4 vA; varying vec3 vC;
void main() {
  vec2 q = position.xy * 2.0;
  vec3 wp = vec3(b0.x + q.x * b0.z, b2.z, b0.y + q.y * b0.z);
  vQ = q; vA = vec4(b0.w, b2.x, b2.y, b1.w); vC = b1.rgb;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(wp, 1.0);
}`;
const FS_SUELO = /* glsl */`
varying vec2 vQ; varying vec4 vA; varying vec3 vC;
${RUIDO}
// Grietas: siete rayos quebrados desde el centro que se acortan al apagarse
float grieta(vec2 q, float sem, float edad) {
  float r = length(q), an = atan(q.y, q.x), m = 0.0;
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    float a0 = (fi + h21(vec2(fi, sem)) * 0.7) * 0.8976;
    float len = (0.38 + 0.6 * h21(vec2(sem, fi + 9.0))) * (1.0 - edad * 0.9);
    float da = an - a0 - sin(r * 13.0 + fi * 2.0) * 0.1 * r;
    da = atan(sin(da), cos(da));
    float perp = abs(sin(da)) * r;
    float w = 0.026 * (1.0 - r / max(len, 0.02)) + 0.006;
    m = max(m, step(abs(da), 1.3) * (1.0 - smoothstep(w * 0.55, w, perp)) * step(r, len));
  }
  return m;
}
void main() {
  float tipo = vA.x, edad = vA.y, sem = vA.z, alfa = vA.w;
  vec2 q = vQ; float r = length(q);
  float a = 0.0;
  if (tipo < 0.5) {                      // sombra de contacto: blanda, más oscura al centro
    float s = 1.0 - smoothstep(0.12, 1.0, r);
    a = alfa * s * s;
  } else if (tipo < 1.5) {               // mancha oscura de bordes mordidos que se achica al apagarse
    float n = vn(q * 2.4 + sem * 7.0);
    float d = (1.0 - r) + (n - 0.5) * 0.75 - edad * 1.15 - 0.08;
    a = alfa * smoothstep(0.0, 0.14, d) * (0.7 + 0.3 * smoothstep(0.1, 0.5, d));
  } else {                               // grietas sobre una mancha tenue
    float n = vn(q * 3.0 + sem * 5.0);
    float halo = smoothstep(0.0, 0.3, (1.0 - r) + (n - 0.5) * 0.5 - edad * 1.0 - 0.45) * 0.5;
    a = alfa * max(grieta(q, sem, edad), halo);
  }
  if (a < 0.004) discard;
  gl_FragColor = vec4(vC * a, a);
  #include <colorspace_fragment>
}`;

const mezcla = { transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;

// Los tres pesos de un golpe (liviano / medio / pesado): todo lo de una receta sale en el MISMO cuadro y escala con esto. estr = radio de la
// estrella (m) y vida (s, 0,15–0,25); aro = radio final; chis = chispas y vel su velocidad; po/rpo = bocanadas de polvo y su radio; es =
// escombros; br = brasas; sh = sacudón (amplitud de View.shake); fl = destello de la víctima; hs = cuadros de hitstop visual (solo del
// render: ni las partículas ni el cuerpo de la víctima avanzan; la sim no se entera); sq = aplastamiento de la víctima.
export const PESOS = [
  { estr: 0.26, vida: 0.15, aro: 0.50, chis: 6,  vel: 6.5, po: 2, rpo: 0.13, es: 0, br: 1, sh: 0.04, fl: 0.7, hs: 0, sq: 0 },
  { estr: 0.38, vida: 0.20, aro: 0.80, chis: 10, vel: 8.5, po: 3, rpo: 0.17, es: 3, br: 3, sh: 0.16, fl: 1.0, hs: 2, sq: 0.5 },
  { estr: 0.55, vida: 0.25, aro: 1.15, chis: 15, vel: 11,  po: 4, rpo: 0.24, es: 6, br: 5, sh: 0.34, fl: 1.5, hs: 4, sq: 1 },
] as const;
// Una receta de golpe: p = peso; c = color de la estrella, las chispas y (si no hay `ar`) el aro; po/es/br = color del polvo, el escombro
// y las brasas (sin color, no sale; `ar: false` = sin aro, `estrella: false` = sin estrella); dir = hacia dónde sale el golpe en el plano (sin él, en todas direcciones); k = tamaño (jefes, élites);
// m = deja una mancha (1) o grietas (2) en el piso, de radio mr (m).
export type Golpe = { p: Peso, c: number, ar?: number | false, po?: number, es?: number, br?: number, dir?: number, k?: number, estrella?: boolean, m?: 1 | 2, mr?: number };

export class Fx {
  partes: Parte[] = Array.from({ length: RESERVA }, () => new Parte());
  tope = MAX_VIVAS;           // cuántas pueden vivir a la vez: lleno, la nueva pisa a la más gastada
  escala = 1;                 // multiplica la cantidad de partículas (los estilos pueden bajarla); en el teléfono se suma ×0,6
  t = 0;
  private rn = 20241205;
  private sombras: Sombra[] = Array.from({ length: MAX_SUELO }, () => ({ x: 0, y: 0, r: 0, a: 0 }));
  private nSombras = 0;
  topeMarcas = MAX_MANCHAS;   // cuántas manchas del piso pueden vivir a la vez (la galería lo sube)
  private marcas: Marca[] = Array.from({ length: MAX_SUELO - 8 }, () => ({ k: 1 as const, x: 0, y: 0, rad: 1, life: 0, max: 1, seed: 0, a: 0, vivo: false }));
  readonly aire: THREE.Mesh; private suelo: THREE.Mesh;   // aire: público para que un estilo lo mande a su propia pasada (pixel: capa 4)
  private ga: THREE.InstancedBufferGeometry; private gs: THREE.InstancedBufferGeometry;
  private A: Float32Array[]; private S: Float32Array[];
  private ua = { uT: { value: 0 } };
  private col = new THREE.Color();

  constructor(root: THREE.Object3D) {
    const mk = (n: number, names: string[]) => {
      const arr = names.map(() => new Float32Array(n * 4));
      return arr;
    };
    this.A = mk(RESERVA, ['a0', 'a1', 'a2', 'a3']), this.S = mk(MAX_SUELO, ['b0', 'b1', 'b2']);
    this.ga = quadGeo(), this.gs = quadGeo();
    ['a0', 'a1', 'a2', 'a3'].forEach((n, i) => this.ga.setAttribute(n, new THREE.InstancedBufferAttribute(this.A[i], 4).setUsage(THREE.DynamicDrawUsage)));
    ['b0', 'b1', 'b2'].forEach((n, i) => this.gs.setAttribute(n, new THREE.InstancedBufferAttribute(this.S[i], 4).setUsage(THREE.DynamicDrawUsage)));
    this.ga.instanceCount = this.gs.instanceCount = 0;
    this.aire = new THREE.Mesh(this.ga, new THREE.ShaderMaterial({ vertexShader: VS_AIRE, fragmentShader: FS_AIRE, uniforms: this.ua, ...mezcla }));
    // El suelo no toca el alfa del destino: en el Templo pixel ese alfa es la clase del píxel (tubo.ts) y una sombra de contacto no
    // tiene que volver «partícula» al piso que oscurece (perdería su paleta sin señales)
    this.suelo = new THREE.Mesh(this.gs, new THREE.ShaderMaterial({ vertexShader: VS_SUELO, fragmentShader: FS_SUELO, ...mezcla, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
    for (const m of [this.aire, this.suelo]) m.frustumCulled = false, m.visible = false, m.name = 'fx3d', root.add(m);
    this.suelo.renderOrder = 1; // debajo de los calcos de aviso (renderOrder 2): los avisos quedan enteros encima
    this.aire.renderOrder = 4;  // encima de todo lo transparente
  }

  // 0..1 determinista
  rnd() { this.rn = (this.rn * 16807) % 2147483647; return this.rn / 2147483647; }
  seed(n: number) { this.rn = (Math.abs(Math.floor(n)) % 2147483646) + 1; }
  // Tamaño final: en el teléfono (< 900 px) todo lo que se dibuja de impacto sube un 20 %, porque ahí un metro son la mitad de píxeles
  tam(v: number) { return v * (innerWidth < 900 ? 1.2 : 1); }
  // Cantidad final: la base × la escala de los estilos × el teléfono (×0,6 por debajo de 900 px de ancho); lo que era algo, queda en 1 como mínimo
  n(base: number) { return base <= 0 ? 0 : Math.max(1, Math.round(base * this.escala * (innerWidth < 900 ? 0.6 : 1))); }
  get vivas() { let c = 0; for (const p of this.partes) if (p.life > 0) c++; return c; }

  // La galería de la escena 12 dispara 35 recetas juntas: sube los topes (el juego usa MAX_VIVAS y MAX_MANCHAS)
  galeria(on: boolean) { this.tope = on ? RESERVA : MAX_VIVAS, this.topeMarcas = on ? this.marcas.length : MAX_MANCHAS; }

  limpiar() {
    for (const p of this.partes) p.life = 0, p.mesh.visible = false;
    for (const m of this.marcas) m.vivo = false;
    this.nSombras = 0;
    this.subir();
  }

  // ---- alta de partículas
  private cur = 0;
  private nueva(): Parte {
    const n = this.tope;
    let q: Parte | null = null, peor = 2;
    for (let i = 0; i < n; i++) {
      const p = this.partes[(this.cur + i) % n];
      if (p.life <= 0) { q = p, this.cur = (this.cur + i + 1) % n; return q; }
      const k = p.life / p.max; // lleno: se pisa la más gastada (a igual desgaste, la siguiente del anillo: no siempre la misma)
      if (k < peor) peor = k, q = p;
    }
    this.cur = (this.cur + 1) % n;
    return q!;
  }
  private add(k: Tipo, x: number, y: number, z: number, vx: number, vy: number, vz: number, hex: number, life: number, s0: number, s1: number, o: Partial<Parte> = {}) {
    const p = this.nueva();
    this.col.setHex(hex);
    Object.assign(p, { k, x, y, z, vx, vy, vz, life, max: life, s0, s1, asp: 1, drag: 0, g: 14, r: this.col.r, gr: this.col.g, b: this.col.b, seed: this.rnd(), rot: 0, vr: 0, rb: 0, quieta: false }, o);
    p.mesh.visible = true;
    return p;
  }

  // ---- los tipos (recetas con los rangos que se ven bien; la cantidad `n` pasa por this.n)
  // Chispas: agujas que salen en abanico de `ang` ± `abre` con la punta clara; caen y rebotan una vez
  chispas(x: number, y: number, h: number, n: number, ang: number, abre: number, vel: number, hex: number, vida = 0.3, ancho = 0.035) {
    for (let i = this.n(n); i > 0; i--) {
      const a = ang + (this.rnd() - 0.5) * 2 * abre, v = vel * (0.45 + 0.75 * this.rnd());
      this.add(TIPO.CHISPA, x, y, h, Math.cos(a) * v, Math.sin(a) * v, 1 + 3 * this.rnd(), hex, vida * (0.6 + 0.8 * this.rnd()), ancho * (0.8 + 0.5 * this.rnd()), ancho, { asp: 3 + 2.5 * this.rnd(), drag: 2.4, g: 14 });
    }
  }
  // Polvo: bocanadas que se inflan al salir y se erosionan; `imp` es cuánto salen disparadas
  polvo(x: number, y: number, h: number, n: number, radio: number, hex: number, imp = 1.2, dx = 0, dy = 0) {
    for (let i = this.n(n); i > 0; i--) {
      const a = this.rnd() * Math.PI * 2, v = imp * (0.3 + 0.7 * this.rnd());
      this.add(TIPO.POLVO, x + Math.cos(a) * radio * 0.4, y + Math.sin(a) * radio * 0.4, h, Math.cos(a) * v + dx, Math.sin(a) * v + dy, 0.3 + 0.7 * this.rnd(), hex,
        0.38 + 0.3 * this.rnd(), radio * (0.5 + 0.25 * this.rnd()), radio * (1.25 + 0.6 * this.rnd()), { drag: 4, g: -0.6 });
    }
  }
  // Escombros: trozos angulosos que saltan, rebotan y se asientan; se comen al final
  escombros(x: number, y: number, h: number, n: number, radio: number, hex: number, pot = 1) {
    for (let i = this.n(n); i > 0; i--) {
      const a = this.rnd() * Math.PI * 2, v = (1.2 + 2.6 * this.rnd()) * pot;
      this.add(TIPO.ESCOMBRO, x, y, h, Math.cos(a) * v, Math.sin(a) * v, (2.5 + 3 * this.rnd()) * pot, hex, 0.75 + 0.45 * this.rnd(), radio * (0.7 + 0.6 * this.rnd()), radio,
        { drag: 0.3, g: 20, rot: this.rnd() * 6.28, vr: (this.rnd() - 0.5) * 24 });
    }
  }
  // Estrella de cuatro puntas: nace de golpe, se sostiene un instante y se acorta
  estrella(x: number, y: number, h: number, radio: number, hex: number, vida = 0.2) {
    this.add(TIPO.ESTRELLA, x, y, h, 0, 0, 0, hex, vida, radio, radio, { rot: this.rnd() * 0.5 });
  }
  // Brasas: suben titilando y se achican
  brasas(x: number, y: number, h: number, n: number, hex: number, abre = 0.3, sube = 1.6, vida = 0.9) {
    for (let i = this.n(n); i > 0; i--) {
      this.add(TIPO.BRASA, x + (this.rnd() - 0.5) * abre, y + (this.rnd() - 0.5) * abre, h, (this.rnd() - 0.5) * 0.9, (this.rnd() - 0.5) * 0.9, sube * (0.5 + 0.6 * this.rnd()), hex,
        vida * (0.6 + 0.8 * this.rnd()), 0.07 * (0.7 + 0.6 * this.rnd()), 0.07, { drag: 0.9, g: -1.2 });
    }
  }
  // Líneas de velocidad: quedan atrás del movimiento (`ang` = hacia dónde va) a lo largo de `largo` m
  lineas(x: number, y: number, h: number, ang: number, n: number, largo: number, hex: number, ancho = 0.9) {
    const ux = Math.cos(ang), uy = Math.sin(ang);
    for (let i = this.n(n); i > 0; i--) {
      const o = (this.rnd() - 0.5) * 2 * ancho, s = (this.rnd() - 0.5) * 0.6;
      this.add(TIPO.LINEA, x - uy * o + ux * s, y + ux * o + uy * s, h + (this.rnd() - 0.3) * 0.7, -ux * (1 + 2 * this.rnd()), -uy * (1 + 2 * this.rnd()), 0, hex, 0.16 + 0.14 * this.rnd(), 0.035, 0.035, { asp: largo / 0.07 * (0.6 + 0.5 * this.rnd()) });
    }
  }
  // Aro de frente a la cámara a la altura del golpe (lo que se infla y se erosiona); `onda` es el mismo aro tendido en el piso
  aro(x: number, y: number, h: number, r0: number, r1: number, hex: number, vida = 0.25) { this.add(TIPO.ARO, x, y, h, 0, 0, 0, hex, vida, r0, r1); }
  onda(x: number, y: number, r0: number, r1: number, hex: number, vida = 0.3) { this.add(TIPO.ONDA, x, y, 0.07, 0, 0, 0, hex, vida, r0, r1); }

  // Un golpe completo en un solo cuadro: bocanada + escombros + estrella + aro + chispas + brasas (+ mancha en el piso). Devuelve el peso
  // (sacudón, destello, hitstop) para que quien llama lo aplique.
  golpe(x: number, y: number, h: number, o: Golpe) {
    const w = PESOS[o.p], k = this.tam(o.k ?? 1), dir = o.dir, ux = dir === undefined ? 0 : Math.cos(dir), uy = dir === undefined ? 0 : Math.sin(dir);
    if (o.po !== undefined) this.polvo(x, y, Math.min(h, 0.35), w.po, w.rpo * k, o.po, 1.1 + 0.5 * o.p, ux * 0.8, uy * 0.8);
    if (o.es !== undefined && w.es) this.escombros(x, y, h, w.es, 0.085 * k * (0.8 + 0.25 * o.p), o.es, 0.75 + 0.15 * o.p);
    if (o.estrella !== false) this.estrella(x, y, h, w.estr * k, o.c, w.vida);
    if (o.ar !== false) this.aro(x, y, h, w.aro * 0.3 * k, w.aro * k, o.ar ?? o.c, 0.16 + 0.04 * o.p);
    this.chispas(x, y, h, w.chis, dir ?? 0, dir === undefined ? Math.PI : 0.8, w.vel * (0.8 + 0.2 * k), o.c, 0.26 + 0.05 * o.p, 0.045 * Math.min(1.3, k));
    if (o.br !== undefined && w.br) this.brasas(x, y, h, w.br, o.br, 0.3, 1.6, 0.8);
    if (o.m !== undefined) this.mancha(x, y, (o.mr ?? 0.9) * k, o.m, 1.7, o.p === 2 ? 0.45 : 0.3);
    return w;
  }
  // Una partícula suelta de las que pide render.ts (los «tells» de las piezas, View.emit): `k` elige la forma; el tamaño `size` es el de
  // antes (lado del cubito) y acá pasa a radio. Mismo pool y mismo tope que todo lo demás.
  emitir(k: Tipo, x: number, y: number, h: number, vx: number, vy: number, vz: number, hex: number, life: number, size: number, g: number) {
    if (k === TIPO.CHISPA) this.add(k, x, y, h, vx, vy, vz, hex, life, size * 0.55, size * 0.55, { asp: 3.2, drag: 1.5, g });
    else if (k === TIPO.BRASA) this.add(k, x, y, h, vx, vy, vz, hex, life, size * 1.5, size * 1.5, { drag: 0.9, g });
    else this.add(TIPO.POLVO, x, y, h, vx, vy, vz, hex, life, size * 0.8, size * 1.6, { drag: 3, g });
  }

  // ---- manchas del piso: mancha oscura (k 1) o grietas (k 2) que se apagan en `vida` s; tope MAX_MANCHAS (pisa la más vieja)
  mancha(x: number, y: number, rad: number, k: 1 | 2 = 1, vida = 1.8, a = 0.5) {
    const lis = this.marcas.slice(0, this.topeMarcas);
    let m = lis.find(q => !q.vivo);
    if (!m) { m = lis[0]; for (const q of lis) if (q.life / q.max < m.life / m.max) m = q; }
    Object.assign(m, { k, x, y, rad, life: vida, max: vida, seed: this.rnd() * 50, a, vivo: true });
  }

  // ---- sombras de contacto: se piden en cada cuadro (sync) y se dibujan en una sola llamada
  inicioSombras() { this.nSombras = 0; }
  sombra(x: number, y: number, r: number, a: number) {
    if (this.nSombras >= MAX_SUELO - MAX_MANCHAS || a <= 0.004) return;
    const s = this.sombras[this.nSombras++];
    s.x = x, s.y = y, s.r = r, s.a = a;
  }

  // ---- el paso de la física (en subpasos de ≤ 1/30 s) y la subida a la GPU
  paso(dt: number) {
    if (dt > 0) {
      this.t += dt, this.ua.uT.value = this.t;
      let resto = Math.min(dt, 1.5);
      while (resto > 1e-6) { const h = Math.min(resto, 1 / 30); this.avanzar(h); resto -= h; }
    }
    this.subir();
  }
  private avanzar(h: number) {
    for (const p of this.partes) {
      if (p.life <= 0) continue;
      p.life -= h;
      if (p.life <= 0) { p.mesh.visible = false; continue; }
      if (p.quieta || p.k === TIPO.ESTRELLA || p.k === TIPO.ARO || p.k === TIPO.ONDA) continue;
      p.vz -= p.g * h;
      if (p.drag) { const d = Math.exp(-p.drag * h); p.vx *= d, p.vy *= d, p.vz *= d; }
      p.x += p.vx * h, p.y += p.vy * h, p.z += p.vz * h, p.rot += p.vr * h;
      if (p.z < 0.03 && p.vz < 0) {
        if (p.k === TIPO.ESCOMBRO) { // rebota y se asienta
          p.z = 0.03, p.vz = -p.vz * 0.38, p.vx *= 0.55, p.vy *= 0.55, p.vr *= 0.5, p.rb++;
          if (Math.abs(p.vz) < 1.1) p.quieta = true, p.vx = p.vy = p.vz = p.vr = 0;
        } else if (p.k === TIPO.CHISPA) { // rebota una vez y se apaga pronto
          p.z = 0.03, p.vz = -p.vz * 0.3, p.vx *= 0.6, p.vy *= 0.6, p.life = Math.min(p.life, 0.09);
        } else if (p.k === TIPO.POLVO) p.z = 0.03, p.vz = 0; // el polvo se arrastra por el piso
      }
    }
    for (const m of this.marcas) if (m.vivo && (m.life -= h) <= 0) m.vivo = false;
  }
  // Radio de dibujo según el tipo y la edad (0 recién nacida … 1 gastada): lo que da el inflarse, el pop y el comerse
  private radio(p: Parte, e: number): number {
    const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    switch (p.k) {
      case TIPO.POLVO: return (p.s0 + (p.s1 - p.s0) * (1 - Math.pow(1 - e, 2.2))) * (1 - 0.3 * sm(0.6, 1, e));
      case TIPO.ESCOMBRO: return p.s0 * (1 - sm(0.72, 1, e));
      case TIPO.ESTRELLA: return p.s0 * (e < 0.3 ? 0.4 + 0.6 * (e / 0.3) : 1 - 0.7 * ((e - 0.3) / 0.7));
      case TIPO.BRASA: return p.s0 * (1 - e * 0.6);
      case TIPO.CHISPA: return p.s0 * (1 - 0.35 * e);
      case TIPO.ARO: case TIPO.ONDA: return p.s0 + (p.s1 - p.s0) * (1 - (1 - e) * (1 - e));
      default: return p.s0;
    }
  }
  private subir() {
    const [a0, a1, a2, a3] = this.A;
    let n = 0;
    for (const p of this.partes) {
      if (p.life <= 0) continue;
      const e = 1 - p.life / p.max, i = n * 4;
      a0[i] = p.x, a0[i + 1] = p.z, a0[i + 2] = p.y, a0[i + 3] = this.radio(p, e);
      a1[i] = p.vx, a1[i + 1] = p.vz, a1[i + 2] = p.vy, a1[i + 3] = p.k;
      a2[i] = p.r, a2[i + 1] = p.gr, a2[i + 2] = p.b, a2[i + 3] = e;
      a3[i] = p.seed, a3[i + 1] = p.rot, a3[i + 2] = p.asp, a3[i + 3] = p.k === TIPO.BRASA ? 1 : 0;
      n++;
    }
    this.ga.instanceCount = n, this.aire.visible = n > 0;
    for (const nm of ['a0', 'a1', 'a2', 'a3']) (this.ga.getAttribute(nm) as THREE.InstancedBufferAttribute).needsUpdate = true;
    // piso: las sombras primero (quedan debajo) y las manchas después
    const [b0, b1, b2] = this.S;
    let m = 0;
    for (let k = 0; k < this.nSombras; k++, m++) {
      const s = this.sombras[k], i = m * 4;
      b0[i] = s.x, b0[i + 1] = s.y, b0[i + 2] = s.r, b0[i + 3] = 0;
      b1[i] = b1[i + 1] = b1[i + 2] = 0, b1[i + 3] = s.a;
      b2[i] = 0, b2[i + 1] = 0, b2[i + 2] = 0.012;
    }
    for (const q of this.marcas) {
      if (!q.vivo) continue;
      const e = 1 - q.life / q.max, i = m * 4;
      b0[i] = q.x, b0[i + 1] = q.y, b0[i + 2] = q.rad, b0[i + 3] = q.k;
      b1[i] = 0.02, b1[i + 1] = 0.018, b1[i + 2] = 0.026, b1[i + 3] = q.a * (1 - Math.max(0, (e - 0.55) / 0.45) * 0.6);
      b2[i] = e, b2[i + 1] = q.seed, b2[i + 2] = 0.013 + q.k * 0.0005;
      m++;
    }
    this.gs.instanceCount = m, this.suelo.visible = m > 0;
    for (const nm of ['b0', 'b1', 'b2']) (this.gs.getAttribute(nm) as THREE.InstancedBufferAttribute).needsUpdate = true;
  }
}
