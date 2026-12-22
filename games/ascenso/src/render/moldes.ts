// Siluetas de los enemigos que piensan en mentes.ts y jefes.ts, y cómo se mueve cada pieza. Medidas en metros, frente hacia +Z.
import type { BufferGeometry, Mesh } from 'three';
import type { Clave, Enemigo } from '../sim/enemigos.ts';
import { v3 } from '../sim/vec.ts';
import { Talla } from './talla.ts';

export type Partes = Record<string, BufferGeometry>;
/** Dato 1: carne paja (punto débil); dato 2: lo que daña. */
export const t = (f: (t: Talla) => void, dato = 0): BufferGeometry => { const x = new Talla(); x.extra = [dato, 0, 0]; f(x); return x.geometria(); };
const vuelta = (n: number, f: (a: number, i: number) => void): void => { for (let i = 0; i < n; i++) f((i / n) * Math.PI * 2, i); };
export type Nueva = Exclude<Clave, 'enjambre' | 'tirador' | 'guardian' | 'vigia'>;

export const nuevos = (): Record<Nueva, Partes> => ({
  plomada: { // un peso de plomo con falda de filo: gira a la altura que va a cortar
    peso: t((x) => x.prisma(0, 0, 0, 0.04, 0.04, 0.72, 0.72, 0.62).prisma(0, 0.62, 0, 0.72, 0.72, 0.3, 0.3, 0.34).prisma(0, 0.96, 0, 0.1, 0.1, 0.06, 0.06, 0.9)),
    falda: t((x) => x.disco(0, 0.62, 0, 1.02, 0.07, 12, 0.34), 2),
  },
  zarza: { // un nudo de espinas que se abre para sembrar
    nudo: t((x) => x.prisma(0, 0, 0, 1.3, 1.3, 0.7, 0.7, 0.5).prisma(0, 0.5, 0, 0.7, 0.7, 0.95, 0.95, 0.45)),
    espinas: t((x) => vuelta(6, (a) => { const s = Math.sin(a), c = Math.cos(a); x.barra(v3(s * 0.3, 0.7, c * 0.3), v3(s * 0.85, 1.3, c * 0.85), 0.2).barra(v3(s * 0.85, 1.3, c * 0.85), v3(s * 0.7, 2.05, c * 0.7), 0.13); })),
    boca: t((x) => x.prisma(0, 0.95, 0, 0.5, 0.5, 0.06, 0.06, 0.7), 2),
  },
  arpia: { // dos alas de cuchilla y un pico
    lomo: t((x) => x.prisma(0, 0.3, -0.7, 0.1, 0.5, 0.3, 0.9, 0.35, 0, 0.3).recta(0, 0.5, -0.95, 0.5, 0.06, 0.4)),
    ala: t((x) => { x.barra(v3(0.1, 0, 0.1), v3(1.15, 0.25, -0.25), 0.34, 0.07).barra(v3(1.15, 0.25, -0.25), v3(2, 0, -0.95), 0.2, 0.05); }),
    pico: t((x) => x.barra(v3(0, 0.5, 0.15), v3(0, 0.38, 1.05), 0.2, 0.16), 2),
  },
  mortero: { // un cuenco panzón que mira al cielo
    panza: t((x) => { x.prisma(0, 0, 0, 1, 1, 1.6, 1.6, 0.6).prisma(0, 0.6, 0, 1.6, 1.6, 1.2, 1.2, 0.5); for (const s of [-1, 1]) x.recta(s * 0.72, 0.18, 0, 0.3, 0.36, 1.7); }),
    tubo: t((x) => x.prisma(0, 0, 0, 0.7, 0.7, 0.98, 0.98, 1).prisma(0, 1, 0, 0.98, 0.98, 0.9, 0.9, 0.14)), brasa: t((x) => x.recta(0, 1.12, 0, 0.62, 0.08, 0.62), 2),
  },
  anguila: { // una hoja que nada: cabeza de cuña, lomo en tres tramos y aletas
    cabeza: t((x) => x.prisma(0, 0.24, 0.2, 0.5, 0.3, 0.3, 0.2, 0.42, 0, 0.1).barra(v3(0, 0.45, 0.3), v3(0, 0.36, 1.15), 0.42, 0.3)), diente: t((x) => { for (const s of [-1, 1]) x.barra(v3(s * 0.16, 0.34, 0.8), v3(s * 0.05, 0.26, 1.35), 0.1, 0.08); }, 2),
    medio: t((x) => x.barra(v3(0, 0, 0), v3(0, 0, -0.95), 0.42, 0.4).barra(v3(0, 0.2, -0.1), v3(0, 0.62, -0.7), 0.08, 0.3)), cola: t((x) => x.barra(v3(0, 0, 0), v3(0, 0, -1), 0.26, 0.28).barra(v3(0, 0, -0.9), v3(0, 0.5, -1.6), 0.07, 0.34).barra(v3(0, 0, -0.9), v3(0, -0.35, -1.4), 0.07, 0.26)),
  },
  rondana: { // una polea con filo que cuelga del riel
    rueda: t((x) => x.disco(0, 0, 0, 0.78, 0.16, 14, 0.5)), dientes: t((x) => vuelta(7, (a) => { const s = Math.sin(a), c = Math.cos(a); x.barra(v3(s * 0.76, 0, c * 0.76), v3(s * 1.06 + c * 0.2, 0, c * 1.06 - s * 0.2), 0.2, 0.07); }), 2),
    yugo: t((x) => { for (const s of [-1, 1]) x.barra(v3(s * 0.2, 0.8, 0), v3(s * 0.26, -0.1, 0), 0.12, 0.22); x.recta(0, 1.62, 0, 0.5, 0.2, 0.4).barra(v3(0, 0.8, 0), v3(0, 1.55, 0), 0.16, 0.16); }), ojo: t((x) => x.disco(0, 0, 0, 0.24, 0.36, 8, 0.2), 1),
  },
  campana: { // una campana de buzo: faldón de hierro, ojos de buey, badajo y la cadena que la cuelga del techo
    faldon: t((x) => vuelta(10, (a) => { const s = Math.sin(a), c = Math.cos(a), k = Math.PI / 5, S = Math.sin(a + k), C = Math.cos(a + k), en = (u: number, v: number, r: number, y: number) => v3(u * r, y, v * r); for (const [r0, y0, r1, y1] of [[3.1, 0.2, 2.6, 0.9], [2.6, 0.9, 2.2, 3], [2.2, 3, 1.5, 4.4], [1.5, 4.4, 0.5, 5]]) x.cuad(en(s, c, r0, y0), en(S, C, r0, y0), en(S, C, r1, y1), en(s, c, r1, y1)); x.cuad(en(S, C, 3.1, 0.2), en(s, c, 3.1, 0.2), en(s, c, 2.6, 0.5), en(S, C, 2.6, 0.5)); })),
    ojos: t((x) => { for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 10, s = Math.sin(a), c = Math.cos(a); x.barra(v3(s * 2.2, 2.2, c * 2.2), v3(s * 2.55, 2.25, c * 2.55), 0.95); } }, 1),
    labio: t((x) => vuelta(20, (a) => { const k = Math.PI / 10; x.barra(v3(Math.sin(a) * 3.05, 0.2, Math.cos(a) * 3.05), v3(Math.sin(a + k) * 3.05, 0.2, Math.cos(a + k) * 3.05), 0.26, 0.2); }), 2),
    badajo: t((x) => x.barra(v3(0, 4, 0), v3(0, 0.6, 0), 0.3).prisma(0, -0.9, 0, 0.5, 0.5, 1.2, 1.2, 0.9).prisma(0, 0, 0, 1.2, 1.2, 0.4, 0.4, 0.8)),
    cadena: t((x) => { x.disco(0, 5.3, 0, 0.7, 0.3, 10, 0.3); for (let y = 5.4; y < 44; y += 1.5) { const k = Math.round(y / 1.5) % 2; x.recta(0, y + 0.75, 0, k ? 0.7 : 0.2, 1.7, k ? 0.2 : 0.7); } }),
  },
  fraguador: { // un horno con hombros y dos mazas
    base: t((x) => x.prisma(0, 0, 0, 3.8, 3.4, 2.4, 2.2, 1.6)), torso: t((x) => { x.prisma(0, 0, 0, 2.2, 2, 3.9, 2.6, 2.6).prisma(0, 2.6, 0, 4.4, 2.6, 2.6, 1.9, 0.9).prisma(0, 3.5, 0.3, 1, 1, 0.7, 0.8, 0.9); for (const s of [-1, 1]) x.prisma(s * 0.75, 4.2, 0.1, 0.34, 0.34, 0.05, 0.05, 1.4, s * 0.6, 0); }),
    horno: t((x) => { for (const y of [0.9, 1.45, 2]) x.recta(0, y, 1.2, 1.5 + y * 0.2, 0.2, 0.5); x.recta(0, 3.95, 0.72, 0.66, 0.14, 0.2); }, 2),
    lomo: t((x) => x.recta(0, 1.6, -1.25, 1.3, 1.7, 0.2), 1),
    maza: t((x) => x.barra(v3(0, 0, 0), v3(0, -1.4, 0.9), 0.7).barra(v3(0, -1.4, 0.9), v3(0, -1.9, 2.6), 0.5).recta(0, -1.9, 3, 1.7, 1.5, 1.5)), canto: t((x) => x.recta(0, -2.72, 3, 1.5, 0.16, 1.3), 2),
  },
  veleta: { // una veleta de hierro: la flecha apunta, las aspas giran
    eje: t((x) => x.prisma(0, -1.4, 0, 0.06, 0.06, 0.7, 0.7, 2.2).prisma(0, 0.8, 0, 0.7, 0.7, 1, 1, 1).prisma(0, 1.8, 0, 1, 1, 0.08, 0.08, 2)),
    flecha: t((x) => { x.recta(0, 1.4, 0.2, 0.22, 0.34, 4.4); for (const s of [-1, 1]) x.barra(v3(0, 1.4, -2), v3(s * 0.2, 1.4 + s * 0.85, -3), 0.3, 0.1); }), punta: t((x) => x.prisma(0, 0, 0, 1.1, 0.3, 0.05, 0.05, 1.5), 2),
    aspas: t((x) => vuelta(4, (a) => { const s = Math.sin(a), c = Math.cos(a), en = (r: number, k: number, y: number) => v3(s * r + c * k, y, c * r - s * k); x.barra(en(0.4, 0, 0), en(2.3, 0.35, 0.12), 0.75, 0.08).barra(en(2.3, 0.35, 0.12), en(3.4, 1.05, 0), 0.4, 0.06); })), nudo: t((x) => x.disco(0, 1.4, 0, 0.72, 0.5, 8), 1),
  },
  astro: { // un sol partido al medio: dos mitades dentadas y la grieta
    mitad: t((x) => { for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i / 6) * Math.PI, b = a + Math.PI / 6, q = (r: number, c: number, z: number) => v3(Math.cos(c) * r, 2.1 + Math.sin(c) * r, z); x.cuad(q(0.9, a, 0.45), q(2.1, a, 0.3), q(2.1, b, 0.3), q(0.9, b, 0.45)); x.cuad(q(2.1, a, -0.3), q(0.9, a, -0.45), q(0.9, b, -0.45), q(2.1, b, -0.3)); x.cuad(q(2.1, a, 0.3), q(2.1, a, -0.3), q(2.1, b, -0.3), q(2.1, b, 0.3)); x.cuad(q(0.9, a, -0.45), q(0.9, a, 0.45), q(0.9, b, 0.45), q(0.9, b, -0.45)); x.barra(q(2.05, (a + b) / 2, 0), q(3.1, (a + b) / 2, 0), 0.42, 0.24); } }),
    alma: t((x) => x.prisma(0, 1.1, 0, 0.05, 0.05, 1.05, 1.05, 1).prisma(0, 2.1, 0, 1.05, 1.05, 0.05, 0.05, 1), 1), aguja: t((x) => { x.recta(0, 0, 2, 0.16, 0.16, 4); }, 2),
  },
  nucleo: { cristal: t((x) => x.prisma(0, 0, 0, 0.05, 0.05, 1.3, 1.3, 1.1).prisma(0, 1.1, 0, 1.3, 1.3, 0.05, 0.05, 1.1), 1), aro: t((x) => x.disco(0, 1.1, 0, 1.5, 0.1, 16, 0.3)) },
  dia: { // el día: una esfera de paja con corona de espadas
    bola: t((x) => { const q = (a: number, b: number) => v3(Math.cos(b) * Math.sin(a) * 2.7, 3.2 + Math.sin(b) * 2.7, Math.cos(b) * Math.cos(a) * 2.7); for (let i = 0; i < 12; i++) for (let k = 0; k < 6; k++) { const a = (i / 12) * 6.2832, a2 = ((i + 1) / 12) * 6.2832, b = -1.5 + k * 0.5, b2 = b + 0.5; x.cuad(q(a, b), q(a2, b), q(a2, b2), q(a, b2)); } }, 1),
    corona: t((x) => vuelta(14, (a, i) => { const s = Math.sin(a), c = Math.cos(a); x.barra(v3(s * 3.3, 3.2 + c * 3.3, 0), v3(s * (i % 2 ? 4.6 : 5.6), 3.2 + c * (i % 2 ? 4.6 : 5.6), 0), 0.5, 0.2); })),
  },
});
/** Qué piezas van repetidas en espejo. */
export const PARES: Partial<Record<Nueva, string[]>> = { arpia: ['ala'], fraguador: ['maza', 'canto'], astro: ['mitad'] };

/** Mueve las piezas de un enemigo nuevo según su estado. `s` es la pieza espejada. */
export function animar(k: Nueva, p: Record<string, Mesh>, e: Enemigo, reloj: number): void {
  const a = e.aviso, atur = e.estado === 'aturdido' ? 1 : 0;
  if (k === 'plomada') { p.falda.rotation.y = reloj * (3 + a * 22); p.falda.scale.setScalar(1 + a * 0.3); p.peso.rotation.z = atur * 0.6; }
  else if (k === 'zarza') { p.espinas.rotation.y = reloj * 0.6; p.espinas.scale.set(1 + a * 0.35, 1 - a * 0.25, 1 + a * 0.35); p.boca.position.y = a * 0.35; p.nudo.rotation.z = atur * 0.3; }
  else if (k === 'arpia') { const pic = e.estado === 'golpe' ? 1 : 0, f = pic ? -0.55 : a ? 0.75 * a : Math.sin(reloj * 7 + e.id) * 0.42; for (const [n, s] of [['ala', 1], ['alaS', -1]] as const) { p[n].position.set(s * 0.12, 0.5, -0.1); p[n].rotation.set(0, pic * s * 0.7, s * f); } p.lomo.rotation.x = pic * 0.3 - a * 0.25; }
  else if (k === 'mortero') { const r = e.estado === 'sigue' && e.t < 0.25 ? 1 - e.t * 4 : 0; for (const n of ['tubo', 'brasa']) { p[n].position.set(0, 0.85 - r * 0.35 - a * 0.12, 0); p[n].rotation.x = 0.28 + atur * 0.8; } p.panza.scale.y = 1 - a * 0.12; }
  else if (k === 'anguila') { const v = Math.min(1, Math.hypot(e.vel.x, e.vel.y, e.vel.z) / 8), o = (f: number): number => Math.sin(reloj * 9 - f) * (0.16 + 0.22 * v) * (atur ? 1.8 : 1), alza = e.estado === 'golpe' ? Math.max(-0.9, Math.min(0.9, e.vel.y * 0.07)) : 0; p.cabeza.rotation.y = p.diente.rotation.y = o(0) * 0.5; p.cabeza.rotation.x = p.diente.rotation.x = -alza; p.medio.position.set(0, 0.42, 0.15); p.medio.rotation.set(alza * 0.6, o(1.2), atur * 1.2); const g = p.medio.rotation.y; p.cola.position.set(-Math.sin(g) * 0.9, 0.42 - Math.sin(alza * 0.6) * -0.9, 0.15 - Math.cos(g) * 0.9); p.cola.rotation.set(alza, o(2.4) * 1.5 + g * 0.5, atur * 1.2); p.diente.scale.z = 1 + a * 0.3; }
  else if (k === 'rondana') { const w = reloj * (5 + a * 26 + Math.hypot(e.vel.x, e.vel.z) * 1.4); for (const n of ['rueda', 'dientes', 'ojo']) { p[n].position.y = 0.8; p[n].rotation.set(w, 0, Math.PI / 2, 'ZXY'); } p.yugo.rotation.z = Math.sin(reloj * 3) * 0.05 + atur * 0.5; }
  else if (k === 'campana') { const q = e.quiebre > 0 ? 1 : 0, gol = Math.sin(reloj * 5) * (0.14 + a * 0.5) * (1 - q); p.badajo.rotation.set(gol, 0, gol * 0.4); p.badajo.position.y = 0; for (const n of ['faldon', 'ojos', 'labio']) { p[n].rotation.z = Math.sin(reloj * 2.2) * (0.03 + q * 0.09); p[n].rotation.x = -gol * 0.18; } p.ojos.scale.setScalar(1 + a * 0.03); p.cadena.rotation.y = -e.yaw; }
  else if (k === 'fraguador') {
    const g = a, abre = e.abierto > 0 ? 1 : 0, baja = e.t % 100; p.torso.position.y = p.horno.position.y = p.lomo.position.y = 1.5 + Math.sin(reloj * 1.7) * 0.06 - abre * 0.5; p.torso.rotation.x = p.horno.rotation.x = p.lomo.rotation.x = abre * 0.35 - g * 0.12;
    for (const [m, c, s] of [['maza', 'canto', 1], ['mazaS', 'cantoS', -1]] as const) for (const n of [m, c]) { p[n].position.set(s * 2.35, 4.3 - abre * 0.6, 0.2); p[n].rotation.set(g > 0.9 ? 0.35 : -g * 2 + Math.sin(baja * 1.3 + s) * 0.05 + abre * 0.4, s * -0.15, 0); }
  } else if (k === 'veleta') { p.aspas.position.y = 0.55; p.aspas.rotation.y = reloj * (e.abierto > 0 ? 1.5 : 7 + a * 14); p.punta.position.set(0, 1.4, 2.3); p.punta.rotation.x = Math.PI / 2; const q = e.estado === 'golpe' ? 0.12 : 0; p.eje.rotation.x = q; p.flecha.scale.z = 1 + a * 0.2; for (const n of ['eje', 'flecha', 'nudo']) p[n].position.y = e.abierto > 0 ? -0.4 : 0; }
  else if (k === 'astro') { const h = 0.12 + a * 0.5 + (e.abierto > 0 ? 0.9 : 0); p.mitad.position.x = h; p.mitadS.position.x = -h; p.alma.rotation.y = reloj * 2; p.alma.scale.setScalar(1 + a * 0.35); p.aguja.position.y = 2.1; p.aguja.rotation.z = 0; p.aguja.rotation.x = reloj * 1.6; }
  else if (k === 'nucleo') { p.cristal.scale.setScalar(1 + Math.sin(reloj * 5 + e.id) * 0.06); p.aro.rotation.set(Math.sin(reloj) * 0.3, reloj * 1.5, 0.2); } else { p.corona.rotation.y = -e.yaw; p.corona.position.y = 0; p.bola.rotation.y = reloj * 0.2; }
}
