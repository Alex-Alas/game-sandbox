// Anticipación de las piezas: UNA función pura que, con lo que la sim ya dice (f.st, el = t − f.stT, f.wn y los tiempos del
// ataque: windF y la duración del golpe y del recobro), devuelve la POSE del cuerpo. No guarda estado propio, así que no se
// puede desincronizar del calco del piso: si el calco llega al 100 %, la pose está en el último cuadro de la anticipación, y
// el cuadro en que el calco destella es el del snap. Receta de la skill de animación (arte-2d-gran-produccion):
//   ANTICIPACIÓN en sentido contrario al golpe y proporcional al peso (los livianos 1–2 cuadros, los pesados larga),
//   TENSIÓN que sigue derivando (temblor que crece), SNAP que llega de golpe (estirar), follow-through, SOSTENER el
//   contacto y un RECOBRO más lento en lo pesado.
// El render solo aplica la pose al grupo `v.g` (y a una o dos sub-partes con marca userData.rol): lo que un estilo cuelgue
// de `v.g` se mueve solo. La pose NO toca la sim: el calco sigue en f.x/f.y y la hitbox es la de la sim; el cuerpo se
// desplaza como mucho FWD_MAX (0,45 m) y el resto es inclinación, escala y giro.
// Convención (marco local de la pieza: +x = hacia donde mira, +y arriba): `lean` > 0 inclina hacia ATRÁS (anticipación),
// < 0 hacia adelante (golpe); `spin` suma al giro de la mirada (sobre el eje vertical).
import type { Kind, St, Foe } from './sim/state.ts';
import { sec } from './sim/state.ts';
import { KINDS, windF } from './sim/foes.ts';
import { DAMA } from './sim/boss.ts';
import type { Cfg } from './sim/params.ts';

// Una sub-parte del modelo (el arma, la cúpula, los brazos…): desplazamientos y giros que se SUMAN a lo que traía el
// modelo y escalas que lo MULTIPLICAN
export type Parte = { x: number, y: number, z: number, rx: number, ry: number, rz: number, sx: number, sy: number, sz: number };
export type Pose = {
  fwd: number, side: number, up: number, // m: adelante, a un costado y arriba (ya con el temblor)
  sx: number, sy: number, sz: number,    // escala del cuerpo (sx a lo largo de la mirada)
  lean: number, roll: number, spin: number, // rad
  top: Parte, top2: Parte,               // la sub-parte principal (v.top) y una segunda (v.top2)
};
// Cuadros (60 Hz) del aviso, del golpe y del recobro de ESTE ataque (windF, act y rec de la pieza)
export type Tiempos = { wf: number, af: number, rf: number };
export type Extra = { calm?: boolean, blinkAgo?: number };

export const FWD_MAX = 0.45;
const parte = (): Parte => ({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1 });
export const nuevaPose = (): Pose => ({ fwd: 0, side: 0, up: 0, sx: 1, sy: 1, sz: 1, lean: 0, roll: 0, spin: 0, top: parte(), top2: parte() });
function reset(o: Pose) {
  o.fwd = o.side = o.up = o.lean = o.roll = o.spin = 0, o.sx = o.sy = o.sz = 1;
  for (const p of [o.top, o.top2]) p.x = p.y = p.z = p.rx = p.ry = p.rz = 0, p.sx = p.sy = p.sz = 1;
}
const cl = (x: number, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const eo = (k: number) => 1 - Math.pow(1 - k, 3);                 // sale rápido y se asienta (la anticipación)
const eio = (k: number) => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; // suave en las dos puntas (el recobro)
const snap = (k: number) => 1 - Math.pow(1 - k, 6);               // el golpe llega casi entero en el primer intermedio
const PARTE_KEYS = ['x', 'y', 'z', 'rx', 'ry', 'rz', 'sx', 'sy', 'sz'] as const;
const POSE_KEYS = ['fwd', 'side', 'up', 'sx', 'sy', 'sz', 'lean', 'roll', 'spin'] as const;
// Mezcla de dos poses (m = 0 → a, m = 1 → b) y «fundido» hacia el reposo (m = 1 deja la pose, 0 la borra)
function mix(o: Pose, a: Pose, b: Pose, m: number) {
  for (const k of POSE_KEYS) o[k] = lerp(a[k], b[k], m);
  for (const k of ['top', 'top2'] as const) for (const j of PARTE_KEYS) o[k][j] = lerp(a[k][j], b[k][j], m);
}
function fade(o: Pose, m: number) {
  o.fwd *= m, o.side *= m, o.up *= m, o.lean *= m, o.roll *= m, o.spin *= m;
  o.sx = 1 + (o.sx - 1) * m, o.sy = 1 + (o.sy - 1) * m, o.sz = 1 + (o.sz - 1) * m;
  for (const p of [o.top, o.top2]) {
    p.x *= m, p.y *= m, p.z *= m, p.rx *= m, p.ry *= m, p.rz *= m;
    p.sx = 1 + (p.sx - 1) * m, p.sy = 1 + (p.sy - 1) * m, p.sz = 1 + (p.sz - 1) * m;
  }
}
// Estirar y aplastar con volumen casi constante: el ancho crece cuando el alto baja (la «sq» del kit 2D)
const vol = (o: Pose) => { o.sx = o.sz = 1 / Math.sqrt(o.sy); };

// Contexto de un cuadro: k = avance del aviso (0–1), a = cuánto va de la anticipación (0–1, sale rápido), el, id…
type Ctx = { k: number, a: number, el: number, wn: number, T: Tiempos, id: number, dir: number };
// Temblor que crece (suma a side/up/roll): determinista en (el, id)
function trem(o: Pose, amp: number, c: Ctx) {
  if (amp <= 0) return;
  const e = c.el, i = c.id;
  o.side += amp * Math.sin(e * 2.9 + i * 1.7) * (0.65 + 0.35 * Math.sin(e * 0.9 + i));
  o.up += amp * 0.45 * Math.sin(e * 3.3 + i * 2.3);
  o.roll += amp * 0.7 * Math.sin(e * 3.7 + i * 0.6);
}

// Perfil de un ataque cuerpo a cuerpo genérico: cuánto se enrosca y cuánto pega
type Prof = {
  back: number, lean: number, crouch: number, // anticipación: retroceso (m), inclinación hacia atrás (rad) y cuánto se agacha
  coil: number,                               // fracción del aviso que dura la anticipación (el resto es tensión)
  trem: number,                               // amplitud (m) del temblor al final del aviso
  lunge: number, strike: number, stretch: number, // golpe: avance (m), inclinación hacia adelante (rad) y estirón
  hold: number, heavy?: boolean,              // recobro: fracción que se sostiene el contacto; lento si es pesado
};
type Def = {
  coil: number, hold: number, heavy?: boolean,
  ranged?: boolean, // sin golpe propio: el disparo es el primer cuadro del recobro (la sim pasa de wind a rec)
  wind(o: Pose, c: Ctx): void,              // dentro del aviso
  hit(o: Pose, s: number, c: Ctx): void,    // el golpe, con s = cuánto llegó (0–1; pasa de 1 un instante: follow-through)
  rec?(o: Pose, u: number, c: Ctx): void,   // recobro propio (u = 0–1); si no, el golpe se desvanece
  open?(o: Pose, el: number, c: Ctx): void, // el Caparazón, abierto tras su golpe
  spin?(st: St, el: number, c: Ctx): number // giro absoluto sobre el eje vertical (Flor)
};
type Partes = { wind?(o: Pose, c: Ctx): void, hit?(o: Pose, s: number, c: Ctx): void };

// El cuerpo de un aviso estándar
function windBody(o: Pose, P: Prof, c: Ctx) {
  o.fwd = -P.back * c.a - 0.05 * P.back * c.k;
  o.lean = P.lean * c.a + 0.1 * P.lean * c.k;
  o.sy = 1 - P.crouch * c.a - 0.25 * P.crouch * c.k, vol(o);
  trem(o, P.trem * c.k * c.k, c);
}
// El cuerpo de un golpe estándar
function hitBody(o: Pose, P: Prof, s: number) {
  o.fwd = P.lunge * s, o.lean = -P.strike * s;
  o.sx = 1 + P.stretch * s, o.sy = 1 / Math.sqrt(o.sx), o.sz = o.sy;
}
const melee = (P: Prof, parts: Partes = {}): Def => ({
  coil: P.coil, hold: P.hold, heavy: P.heavy,
  wind(o, c) { windBody(o, P, c); parts.wind?.(o, c); },
  hit(o, s, c) { hitBody(o, P, s); parts.hit?.(o, s, c); },
});

const DEFS: Partial<Record<Kind, Def>> = {
  // ---- cuerpo a cuerpo liviano: 1–2 cuadros de anticipación y un golpe seco
  peon: melee({ back: 0.14, lean: 0.32, crouch: 0.14, coil: 0.25, trem: 0.03, lunge: 0.34, strike: 0.45, stretch: 0.2, hold: 0.2 }),
  enjambre: melee({ back: 0.2, lean: 0.45, crouch: 0.06, coil: 0.55, trem: 0.05, lunge: 0.38, strike: 0.5, stretch: 0.35, hold: 0.15 }, {
    wind: (o, c) => { o.top.rx = (0.35 + 0.65 * c.k) * 0.9 * Math.sin(c.el * 2.7); }, // las alas zumban cada vez más
    hit: (o, _s, c) => { o.top.rx = 0.9 * Math.sin(c.el * 2.7); },
  }),
  escudero: melee({ back: 0.1, lean: 0.22, crouch: 0.08, coil: 0.35, trem: 0.02, lunge: 0.3, strike: 0.3, stretch: 0.12, hold: 0.25 }, { // el escudo se echa atrás y embiste
    wind: (o, c) => { o.top.x = -0.24 * c.a, o.top.y = 0.08 * c.a, o.top.rz = 0.3 * c.a; },
    hit: (o, s) => { o.top.x = 0.52 * s, o.top.y = 0.02 * s, o.top.rz = -0.08 * s; },
  }),
  carcelero: melee({ back: 0.12, lean: 0.2, crouch: -0.06, coil: 0.5, trem: 0.02, lunge: 0.32, strike: 0.4, stretch: 0.18, hold: 0.3 }, { // se estira y abre los brazos; al golpe los cierra
    wind: (o, c) => { o.top.y = 0.28 * c.a, o.top.x = -0.06 * c.a, o.top.sz = 1 + 0.65 * c.a, o.top.rz = 0.25 * c.a; },
    hit: (o, s) => { o.top.y = 0.28 * (1 - s) - 0.12 * s, o.top.x = 0.45 * s, o.top.sz = lerp(1.65, 0.45, s), o.top.rz = lerp(0.25, -0.1, s); },
  }),
  // ---- cuerpo a cuerpo pesado: anticipación larga y con temblor, el contacto se sostiene y el recobro es lento
  verdugo: melee({ back: 0.22, lean: 0.26, crouch: 0.05, coil: 0.55, trem: 0.035, lunge: 0.32, strike: 0.5, stretch: 0.1, hold: 0.4, heavy: true }, { // el hacha sube por encima del hombro y cae
    // el pivote es la mano y el mango sube desde ahí: el hacha se levanta por encima y detrás del hombro (el brazo sube y el filo cae
    // hacia atrás) y el hachazo la baja pasando por arriba hasta adelante y abajo
    wind: (o, c) => { o.spin = 0.2 * c.a; o.top.rz = 0.2 * c.a + 0.06 * c.k + 0.04 * c.k * Math.sin(c.el * 2.6 + c.id), o.top.y = 0.42 * c.a, o.top.x = -0.18 * c.a; },
    hit: (o, s) => { o.spin = 0.2 * (1 - s) - 0.15 * s; o.top.rz = lerp(0.26, -2.0, s), o.top.y = lerp(0.42, -0.25, s), o.top.x = lerp(-0.18, 0.2, s); },
  }),
  fintero: melee({ back: 0.16, lean: 0.38, crouch: 0.1, coil: 0.3, trem: 0.02, lunge: 0.3, strike: 0.42, stretch: 0.22, hold: 0.2 }, {
    // el amago (wn 0) es teatro: el puñal alto y atrás. El golpe de verdad (wn 1) es corto y bajo: se tira de cabeza
    wind: (o, c) => {
      if (c.wn === 0) { o.top.rz = 1.0 * c.a, o.top.y = 0.28 * c.a, o.top.x = -0.2 * c.a; return; }
      const e = eo(cl(c.el / Math.max(2, c.T.wf * 0.5)));
      o.fwd = lerp(-0.16, 0.06, e), o.lean = lerp(0.38, -0.3, e), o.sy = lerp(0.9, 0.88, e), o.sx = lerp(1.05, 1.16, e), o.sz = lerp(1.05, 0.95, e);
      o.roll = c.dir * 0.3 * (1 - e), o.top.rz = lerp(1.0, -0.12, e), o.top.y = lerp(0.28, -0.04, e), o.top.x = lerp(-0.2, 0.16, e);
      trem(o, 0.02 * c.k * c.k, c);
    },
    hit: (o, s) => { o.top.x = 0.32 * s, o.top.rz = -0.1 * s, o.top.y = -0.04 * s; },
  }),
  ancla: melee({ back: 0, lean: 0, crouch: 0, coil: 0.55, trem: 0.035, lunge: 0.04, strike: 0, stretch: 0, hold: 0.5, heavy: true }, { // se alza tensándose y cae de golpe, aplastándose
    wind: (o, c) => {
      o.up = 0.22 * c.a + 0.03 * c.k, o.sy = 1 + 0.12 * c.a, o.sx = o.sz = 1 / Math.sqrt(o.sy);
      trem(o, 0.035 * c.k * c.k, c);
      o.top.y = 0.2 * c.a + 0.1 * c.k, o.top.rz = 0.06 * c.k * Math.sin(c.el * 0.5 + c.id);
    },
    hit: (o, s) => { o.up = 0.25 * (1 - s), o.sy = lerp(1.12, 0.74, s), o.sx = o.sz = lerp(0.95, 1.2, s), o.fwd = 0.04 * s, o.top.y = lerp(0.3, -0.12, s); },
  }),
  // ---- embestida: se agacha y retrocede con el frente abajo, tiembla cada vez más; al golpe se estira en la carrera
  sabueso: (() => {
    const hit = (o: Pose, s: number) => { o.sx = 1 + 0.42 * s, o.sy = 1 - 0.2 * s, o.sz = 1 - 0.12 * s, o.lean = -0.1 * s, o.fwd = 0; };
    const SA = nuevaPose(), SB = nuevaPose();
    const d: Def = {
      coil: 0.45, hold: 0.1,
      wind(o, c) {
        o.fwd = -0.3 * c.a - 0.04 * c.k, o.lean = -0.22 * c.a - 0.04 * c.k;
        o.sy = 1 - 0.16 * c.a - 0.03 * c.k, vol(o);
        trem(o, 0.05 * c.k * c.k, c);
      },
      hit,
      rec(o, u, c) { // frena: el frente se levanta un instante y se asienta jadeando
        reset(SA), hit(SA, 1), reset(SB), SB.lean = 0.22, SB.sx = 0.94, SB.sy = 1.06, SB.sz = 1.04;
        mix(o, SA, SB, eo(cl(u / 0.12)));
        fade(o, 1 - eio(cl((u - 0.12) / 0.88)));
        o.sy += 0.03 * Math.sin(c.el * 0.7) * (1 - u);
      },
    };
    return d;
  })(),
  // ---- tiro y mortero: el arma apunta y sube mientras el cuerpo se carga; al disparar, patada hacia atrás
  tirador: {
    coil: 0.4, hold: 0, ranged: true,
    wind(o, c) {
      o.fwd = -0.06 * c.a, o.lean = 0.1 * c.a + 0.02 * c.k, o.sy = 1 - 0.04 * c.a, vol(o);
      o.top.rz = 0.38 * c.a + 0.03 * c.k * Math.sin(c.el * 2.4 + c.id); // el caño sube a apuntar
      trem(o, 0.012 * c.k * c.k, c);
    },
    hit(o, s) { o.fwd = -0.24 * s, o.lean = 0.3 * s, o.sy = 1 - 0.1 * s, vol(o), o.top.rz = 0.7 * s, o.top.x = -0.12 * s; },
  },
  morterista: {
    coil: 0.4, hold: 0, ranged: true,
    wind(o, c) {
      o.fwd = -0.08 * c.a, o.lean = 0.1 * c.a, o.sy = 1 - 0.07 * c.a - 0.02 * c.k, vol(o);
      o.top.rz = 0.46 * c.a + 0.03 * c.k * Math.sin(c.el * 2.8 + c.id), o.top.y = 0.08 * c.a, o.top.x = -0.04 * c.a; // el tubo se levanta a apuntar alto
      trem(o, 0.012 * c.k * c.k, c);
    },
    hit(o, s) { o.fwd = -0.24 * s, o.lean = 0.28 * s, o.sy = 1 - 0.22 * s, vol(o), o.top.y = -0.16 * s, o.top.x = -0.08 * s, o.top.rz = 0.25 * s; },
  },
  // ---- área / golpe al piso: se alza y baja de golpe; el redoble late
  brasero: {
    coil: 0.5, hold: 0, ranged: true,
    wind(o, c) { // un último agachón y se alza, con las brasas que se encienden
      const up = eio(cl((c.k - 0.3) / 0.7)), dip = c.k < 0.3 ? eo(c.k / 0.3) : 1 - up;
      o.sy = 1 - 0.1 * dip + 0.14 * up, vol(o);
      o.up = 0.2 * up, o.lean = 0.08 * c.a;
      trem(o, 0.015 * c.k * c.k, c);
      o.top.y = 0.3 * c.k, o.top.sx = o.top.sy = o.top.sz = 1 + 0.4 * c.k;
    },
    hit(o, s) { o.sy = lerp(1, 0.78, s), o.sx = o.sz = lerp(1, 1.14, s), o.lean = -0.26 * s, o.fwd = 0.1 * s, o.top.y = 0.34 * s, o.top.sx = o.top.sy = o.top.sz = 1 + 0.3 * s; },
  },
  tambor: {
    coil: 0.5, hold: 0, ranged: true,
    wind(o, c) { // el redoble: los golpes se aceleran y el cuerpo late con cada uno
      const ph = (c.k * 2.5 + c.k * c.k * 5) * Math.PI * 2, beat = Math.pow(Math.max(0, Math.sin(ph)), 2);
      o.sy = 1 - 0.07 * beat * (0.5 + c.k), vol(o), o.up = 0.03 * beat, o.lean = 0.06 * c.a;
      o.top.y = 0.16 * Math.abs(Math.sin(ph / 2)), o.top.rz = 0.2 * Math.sin(ph / 2);
      o.top2.sx = o.top2.sy = o.top2.sz = 1 + 0.1 * beat * (0.5 + c.k);
    },
    hit(o, s) { o.sy = lerp(1, 0.8, s), o.sx = o.sz = lerp(1, 1.14, s), o.fwd = 0.08 * s, o.top.y = -0.08 * s, o.top2.sx = o.top2.sy = o.top2.sz = 1 + 0.28 * s; },
  },
  // ---- giro / barrido: toma vuelo girando cada vez más rápido y se infla; al golpe, el giro a toda velocidad
  flor: (() => {
    const A = Math.PI * 3; // 1,5 vueltas en el aviso
    const d: Def = {
      coil: 0.9, hold: 0.25, heavy: true,
      wind(o, c) {
        const g = 1 + 0.2 * Math.pow(c.k, 1.4);
        o.sx = o.sz = g, o.sy = g * (1 - 0.06 * (1 - c.a));
        trem(o, 0.02 * c.k * c.k, c);
        o.top.sx = o.top.sz = 1 + 0.5 * c.k, o.top.y = 0.1 * c.k;
      },
      hit(o, s) { o.sx = o.sz = lerp(1.2, 1.36, s), o.sy = lerp(1.2, 0.92, s), o.top.sx = o.top.sz = lerp(1.5, 1.9, s), o.top.y = lerp(0.1, 0.05, s); },
      spin(st, el, c) { // la vuelta termina en un múltiplo de 2π: un detalle de estilo que mire a +x queda mirando al frente
        const wA = 2 * A / c.T.wf * 1.25;
        if (st === 'wind') return A * c.k * c.k;
        if (st === 'act') return A + wA * Math.min(el, c.T.af);
        const th = A + wA * c.T.af, tgt = Math.ceil(th / (2 * Math.PI)) * 2 * Math.PI, u = cl(el / c.T.rf);
        return th + (tgt - th) * (1 - Math.pow(1 - u, 4));
      },
    };
    return d;
  })(),
  // ---- caparazón: la cúpula vibra mientras avisa y salta al golpe; el abierto/cerrado lo sigue poniendo render.ts
  caparazon: {
    coil: 0.4, hold: 0.2,
    wind(o, c) {
      o.sy = 1 - 0.08 * c.a, vol(o), o.fwd = -0.05 * c.a;
      trem(o, 0.01 * c.k * c.k, c);
      o.top.y = 0.025 * c.k + 0.02 * c.k * Math.sin(c.el * 2.3 + c.id), o.top.rz = 0.06 * c.k * Math.sin(c.el * 1.9 + c.id * 2), o.top.sx = o.top.sz = 1 + 0.04 * c.k;
    },
    hit(o, s) { o.fwd = 0.24 * s, o.lean = -0.28 * s, o.sx = 1 + 0.18 * s, o.sy = 1 / Math.sqrt(o.sx), o.sz = o.sy, o.top.y = 0.2 * s, o.top.rz = -0.3 * s; },
    open(o, el) { // el golpe se asienta: rebota y se abre
      const u = cl(el / 16);
      o.fwd = 0.2 * (1 - eo(u)), o.sy = 1 - 0.1 * (1 - u) * Math.cos(u * 9), vol(o);
    },
  },
  // ---- fatuo: titila y se contrae antes de saltar; al golpe, un destello que se expande y avanza
  fatuo: (() => {
    const cy = 0.75; // la altura de su centro: se escala alrededor de ahí
    const fit = (o: Pose, s: number) => { o.sx = o.sy = o.sz = s, o.up = cy * (1 - s); };
    const d: Def = {
      coil: 0.5, hold: 0.1,
      wind(o, c) { fit(o, 1 - 0.34 * c.a + 0.1 * Math.sin(c.el * 2.1) * (0.3 + c.k)); trem(o, 0.012 * c.k * c.k, c); },
      hit(o, s) { fit(o, 1 + 0.38 * s); o.sx *= 1 + 0.25 * s, o.fwd = 0.42 * s; },
      rec(o, u) { fit(o, 1 + 0.38 * (1 - eo(cl(u * 1.5))) - 0.1 * Math.sin(cl(u) * Math.PI)); },
    };
    return d;
  })(),
};
// La Dama tiene un juego por ataque (f.wn): 0 el barrido, 1 la embestida, 2 el rebote (otra embestida) y 3 el agarre
const DAMA_DEFS: Def[] = [];
{
  // wn 0: el barrido. El cuerpo se retuerce hacia atrás y vuelve de golpe, con el brazo
  DAMA_DEFS[0] = melee({ back: 0.2, lean: 0.14, crouch: 0.06, coil: 0.5, trem: 0.025, lunge: 0.28, strike: 0.3, stretch: 0.1, hold: 0.4, heavy: true }, {
    wind: (o, c) => { o.spin = 0.9 * c.a + 0.12 * c.k; const g = 1 + 0.08 * c.k; o.sx *= g, o.sz *= g; o.top.ry = 0.5 * c.k, o.top.rz = 0.14 * c.a; },
    hit: (o, s) => { o.spin = lerp(1.0, -1.1, s); o.top.ry = lerp(0.5, -0.8, s), o.top.rz = 0.14 * (1 - s); },
  });
  // wn 1 y 2: se agacha y retrocede con el frente abajo y tiembla; al golpe, estirada hacia adelante
  const hit = (o: Pose, s: number) => { o.sx = 1 + 0.18 * s, o.sy = 1 - 0.08 * s, o.sz = 1 - 0.06 * s, o.lean = -0.36 * s, o.fwd = 0, o.top.ry = -0.4 * s; };
  const SA = nuevaPose(), SB = nuevaPose();
  DAMA_DEFS[1] = DAMA_DEFS[2] = {
    coil: 0.55, hold: 0.1, heavy: true,
    wind(o, c) {
      o.fwd = -0.4 * c.a - 0.03 * c.k, o.lean = -0.2 * c.a - 0.04 * c.k, o.sy = 1 - 0.1 * c.a - 0.02 * c.k, vol(o);
      trem(o, 0.05 * c.k * c.k, c);
      o.top.ry = 0.5 * c.a, o.top.y = -0.05 * c.a;
    },
    hit,
    rec(o, u, c) { // patina hasta frenar, con el cuerpo echado hacia atrás, y se endereza despacio
      reset(SA), hit(SA, 1), reset(SB), SB.lean = 0.12, SB.sy = 0.94, SB.sx = 1.04, SB.sz = 1.04;
      mix(o, SA, SB, eo(cl(u / 0.15)));
      fade(o, 1 - eio(cl((u - 0.15) / 0.85)));
      o.sy += 0.015 * Math.sin(c.el * 0.5) * (1 - u);
    },
  };
  // wn 3: el agarre MORADO: se alza con el brazo en alto y cae encima
  DAMA_DEFS[3] = melee({ back: 0.1, lean: 0.12, crouch: -0.07, coil: 0.5, trem: 0.025, lunge: 0.34, strike: 0.35, stretch: 0.14, hold: 0.35, heavy: true }, {
    wind: (o, c) => { o.up = 0.16 * c.a; o.top.rz = 0.8 * c.a + 0.05 * c.k * Math.sin(c.el * 2.4), o.top.y = 0.2 * c.a; },
    hit: (o, s) => { o.up = 0.16 * (1 - s), o.top.rz = lerp(0.85, -0.5, s), o.top.y = lerp(0.2, -0.1, s), o.top.x = 0.2 * s; },
  });
}

// Los tiempos de un ataque (en cuadros) a partir del Foe y la config: el aviso (windF de la sim), el golpe y el recobro
export function tiempos(c: Cfg, f: Foe): Tiempos {
  const d = KINDS[f.kind], m = d.melee;
  if (f.kind === 'dama') {
    const charge = f.wn === 1 || f.wn === 2, a = f.wn === 3 ? DAMA.grab : m!;
    return { wf: windF(c, f), af: charge ? 12 : sec(a.act), rf: sec(charge ? DAMA.charge.rec : f.wn === 3 ? DAMA.grab.rec : m!.rec) };
  }
  return { wf: windF(c, f), af: sec(m?.act ?? d.lunge?.act ?? 0.1), rf: sec(m?.rec ?? d.lunge?.rec ?? 0.4) };
}
// ¿Esta pieza tiene juego propio de anticipación? (las otras: Erizo, Brote, Colgada, conservan lo de siempre)
export const tieneAnim = (kind: Kind) => kind === 'dama' || !!DEFS[kind];

const SX = nuevaPose(), SY = nuevaPose();
// La pose de una pieza. `o` se reutiliza (no asigna): el render llama esto por cada pieza en cada cuadro.
//   st/el/wn: el estado de la sim, cuadros desde que entró y f.wn; T: los tiempos; id: para que cada pieza tiemble distinto;
//   dir: ±1 (f.strafe: hacia dónde amaga el Fintero). Las piezas sin juego propio (Erizo, Brote, Colgada) conservan lo de
//   siempre: aplastarse un 12 % mientras avisan.
export function animFoe(o: Pose, kind: Kind, st: St, el: number, wn: number, T: Tiempos, id: number, dir = 1, x: Extra = {}): Pose {
  reset(o);
  const def = kind === 'dama' ? DAMA_DEFS[wn] ?? DAMA_DEFS[0] : DEFS[kind];
  if (!def) { if (st === 'wind') o.sy = 1 - 0.12 * cl(el / T.wf); return o; }
  const c: Ctx = { k: 0, a: 0, el, wn, T, id, dir };
  if (x.calm && kind === 'dama') { o.up = 0.04 + 0.03 * Math.sin(el * 0.08), o.sx = o.sz = 1.03; return o; } // enroca: quieta, inflándose
  switch (st) {
    case 'wind': {
      c.k = cl(el / Math.max(1, T.wf)), c.a = eo(cl(el / Math.max(2, T.wf * def.coil)));
      def.wind(o, c);
      if (wn > 0 && (kind === 'verdugo' || (kind === 'dama' && wn === 2))) { // aviso encadenado: parte de donde quedó el golpe anterior
        reset(SX), def.hit(SX, 1, c);
        mix(SY, SX, o, eo(cl(el / Math.max(2, T.wf * 0.45))));
        mix(o, SY, SY, 0);
      }
      if (def.spin) o.spin = def.spin('wind', el, c);
      break;
    }
    case 'act': {
      c.k = 1, c.a = 1;
      def.hit(o, snap(cl(el / 2)) * (1 + 0.12 * Math.max(0, 1 - el / 6)), c);
      if (def.spin) o.spin = def.spin('act', el, c);
      break;
    }
    case 'rec': {
      c.k = 1, c.a = 1;
      const r = cl(el / Math.max(1, T.rf));
      if (def.rec) def.rec(o, r, c);
      else {
        def.hit(o, 1, c);
        const u = def.ranged ? r : cl((r - def.hold) / (1 - def.hold));
        fade(o, def.ranged ? Math.pow(1 - r, 2.2) : 1 - (def.heavy ? eio(u) : eo(u)));
      }
      if (def.spin) o.spin = def.spin('rec', el, c);
      break;
    }
    case 'open': def.open?.(o, el, c); break;
    case 'roto': { // postura en cero: se descuelga y se bambolea (se lee «abierto»)
      o.lean = 0.2 + 0.05 * Math.sin(el / 9 + id), o.sy = 0.94, vol(o), o.roll = 0.06 * Math.sin(el / 6 + id * 1.3);
      break;
    }
    case 'move': {
      if (kind === 'fatuo' && x.blinkAgo !== undefined && x.blinkAgo < 12) { // reaparece: surge de la nada
        const s = 0.35 + 0.65 * (1 - Math.pow(1 - cl(x.blinkAgo / 12), 3)) * (1 + 0.15 * Math.sin(x.blinkAgo * 0.6));
        o.sx = o.sy = o.sz = s, o.up = 0.75 * (1 - s);
      }
      break;
    }
    default: break;
  }
  // El cuerpo no se aleja de su calco más de FWD_MAX
  o.fwd = cl(o.fwd, -FWD_MAX, FWD_MAX);
  return o;
}
