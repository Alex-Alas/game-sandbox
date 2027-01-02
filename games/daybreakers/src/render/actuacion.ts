// Qué hace el cuerpo en cada fase de un definitivo. No dibuja: devuelve una pose para `huesos.ts`, igual que `ademanes.ts`, y la usan quien actúa y quien lo ve de a dos.
// Signos: en X, negativo sube brazos y piernas hacia adelante y positivo dobla rodillas. Los brazos se dicen por hacia dónde apuntan.
import type { ClaseId } from '../sim/clases.ts';
import type { Fase } from '../sim/cine.ts';
import { mezclar } from './ademanes.ts';
import { brazo, type N3, type Postura } from './huesos.ts';

const TAU = Math.PI * 2, lim = (x: number): number => Math.max(0, Math.min(1, x)), suave = (a: number, b: number, x: number): number => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** `[momento, pose]`: va rápido de una a otra y después la sostiene, como un dibujo. */
const claves = (u: number, l: [number, Postura][], va = 0.14): Postura => { let i = 0; while (i < l.length - 1 && u >= l[i + 1][0]) i++; return i ? mezclar(l[i - 1][1], l[i][1], suave(l[i][0], l[i][0] + va, u)) : l[0][1]; };
const suma = (p: Postura, q: Postura): Postura => ({ ...p, ...q });
/** Piernas que se repiten: plantado hondo, firme y en el aire. */
const HONDO: Postura = { musloD: [-1.2, 0, -0.3], canillaD: [1.7, 0, 0], musloI: [-0.35, 0, 0.42], canillaI: [1.1, 0, 0] }, ABIERTO: Postura = { musloD: [-0.3, 0, -0.34], canillaD: [0.45, 0, 0], musloI: [-0.1, 0, 0.34], canillaI: [0.35, 0, 0] }, CUELGA: Postura = { musloD: [0.12, 0, -0.06], canillaD: [0.5, 0, 0], pieD: [0.6, 0, 0], musloI: [-0.25, 0, 0.06], canillaI: [0.75, 0, 0], pieI: [0.6, 0, 0] };

type Papel = (u: number, t: number, i: number) => Postura;
function papeles(c: ClaseId): Partial<Record<Fase, Papel>> {
  const D = (a: N3, b?: N3): Postura => brazo(c, 'D', a, b), I = (a: N3, b?: N3): Postura => brazo(c, 'I', a, b), tiembla = (t: number, k: number): number => k * Math.sin(t * 60);
  switch (c) {
    // El sable a la cadera y el cuerpo enroscado. Después ya no está: queda la línea. Al final lo baja despacio, de espaldas a todos.
    case 'cazador': { const iai: Postura = { ...HONDO, cadera: [0.1, 0.5, 0], torso: [0.4, 0.75, 0], cabeza: [0.2, -1.05, 0], ...D([0.45, -0.55, 0.35], [0.75, -0.1, -0.35]), ...I([0.55, -0.45, 0.5], [-0.35, 0.05, 0.6]) };
      return {
        prepara: (u, t) => claves(u, [[0, { ...ABIERTO, torso: [0.05, 0, 0], cabeza: [0.42, 0, 0], ...D([-0.5, -0.8, 0.1], [-0.3, -0.6, 0.7]), ...I([0.5, 0.35, 0.4], [-0.5, 0.85, 0.1]) }], [0.28, iai], [0.72, suma(iai, { torso: [0.52, 0.95 + tiembla(t, 0.015), 0], cabeza: [-0.12, -1.25, 0] })]]),
        corta: (u, _t, i) => suma({ cadera: [0.55, 0, 0], cabeza: [-0.55, 0, 0], musloD: [-1.2, 0, 0], canillaD: [1.1, 0, 0], musloI: [0.9, 0, 0], canillaI: [0.4, 0, 0] }, i % 2 ? claves(u, [[0, { torso: [0.2, 0.9, 0], ...D([0.3, 0.1, 0.9]) }], [0.12, { torso: [0.25, -0.9, 0], ...D([-0.95, 0.2, -0.35]), ...I([0.5, -0.3, -0.8]) }]]) : claves(u, [[0, { torso: [0.1, -0.8, 0], ...D([-0.7, 0.6, -0.3]) }], [0.12, { torso: [0.35, 0.9, 0], ...D([0.55, -0.35, 0.75]), ...I([0.7, 0.3, -0.6]) }]])),
        guarda: (u) => claves(u, [[0, { ...HONDO, torso: [0.25, -0.6, 0], cabeza: [0.3, 0.3, 0], ...D([-0.95, -0.1, 0.2]), ...I([0.6, -0.5, -0.4]) }], [0.2, { ...ABIERTO, torso: [0.05, -0.1, 0], cabeza: [0.45, 0, 0], ...D([-0.6, -0.2, 0.7], [0.1, -0.1, 1]), ...I([0.5, -0.7, 0.3], [-0.5, 0.1, 0.5]) }], [0.66, { ...ABIERTO, torso: [0.1, 0.15, 0], cabeza: [0.55, 0, 0], ...D([-0.2, -0.75, 0.55], [0.7, -0.3, 0.1]), ...I([0.5, -0.75, 0.2], [-0.45, 0, 0.5]) }]], 0.24),
        sale: () => ({ ...ABIERTO, torso: [0.02, 0.1, 0], cabeza: [0.3, 0, 0], ...D([-0.3, -0.9, 0.2], [0.3, -0.7, 0.3]), ...I([0.45, 0.3, 0.45], [-0.5, 0.85, 0.1]) }),
      }; }
    // Planta los pies, vacía el caño al cielo, se agacha como en una largada y el séptimo cohete es ella.
    case 'artillera': return {
      prepara: (u, t) => claves(u, [[0, { ...ABIERTO, torso: [0.2, 0.5, 0], ...D([-0.6, -0.7, 0.2]), ...I([0.5, -0.7, 0.2]) }], [0.3, { ...HONDO, cadera: [-0.1, 0, 0], torso: [-0.28, 0.2, tiembla(t, 0.02)], cabeza: [-0.25, 0, 0], ...D([-0.45, 0.85, 0.45]), ...I([0.55, -0.35, 0.4], [-0.2, 0.3, 0.8]) }]]),
      suelta: (_u, t) => { const r = Math.abs(Math.sin(t * 34)); return { ...HONDO, torso: [-0.3 - 0.12 * r, 0.15, 0], cabeza: [-0.35, 0, 0], ...D([-0.35, 0.9 + 0.1 * r, 0.3]), ...I([0.8, 0.2, -0.2], [0.5, 0.7, 0.1]), y: -0.04 * r }; },
      enciende: (u, t) => { const k = suave(0, 0.5, u), w = tiembla(t, 0.03 * u); return { cadera: [0.45 * k, 0, 0], torso: [0.6 * k, 0, w], cabeza: [-0.95 * k, 0, -w], musloD: [-1.75 * k, 0, -0.15], canillaD: [2.1 * k, 0, 0], musloI: [-0.55 * k, 0, 0.2], canillaI: [1.9 * k, 0, 0], ...D([-0.5, -0.55, -0.7]), ...I([0.5, -0.55, -0.7]) }; },
      vuela: (_u, t) => ({ cadera: [1.38, 0, tiembla(t, 0.05)], torso: [0.06, 0, 0], cabeza: [-0.95, 0, 0], ...D([-0.12, 1, 0.1]), ...I([0.4, -0.85, -0.25]), musloD: [0.1, 0, -0.08], canillaD: [0.1, 0, 0], pieD: [0.5, 0, 0], musloI: [0.02, 0, 0.1], canillaI: [0.35 + tiembla(t, 0.08), 0, 0], pieI: [0.5, 0, 0], y: 0.25 }),
      rebota: (u) => ({ cadera: [-TAU * suave(0, 0.85, u), 0, 0], torso: [0.55 - 0.5 * u, 0, 0], cabeza: [0.35, 0, 0], musloD: [-1.9 + 1.5 * u, 0, -0.2], canillaD: [2 - 1.5 * u, 0, 0], musloI: [-1.5 + 1.2 * u, 0, 0.2], canillaI: [1.9 - 1.3 * u, 0, 0], ...D([-0.95, 0.3, 0.1]), ...I([0.95, 0.3, 0.1]) }),
    };
    // Lanzador de disco: se enrosca hasta que no da más, suelta, y espera derecho como un reloj a que vuelva.
    case 'pendulo': { const listo: Postura = { musloD: [0.05, 0, -0.1], musloI: [-0.05, 0, 0.1], torso: [-0.1, 0, 0], cabeza: [0.15, 0, 0] };
      return {
        prepara: (u, t) => claves(u, [[0, suma(listo, { ...D([-0.2, -0.3, 0.95], [0, 0.5, 0.85]), ...I([0.5, -0.8, 0.2]) })], [0.24, suma(listo, { torso: [-0.15, 0.15, 0], cabeza: [-0.3, 0, 0], ...D([-0.3, 0.95, 0.15]), ...I([0.5, -0.5, -0.6]) })], [0.52, { cadera: [0.12, -0.85, 0], torso: [0.35, -1.05 + tiembla(t, 0.012 * u), -0.1], cabeza: [-0.1, 1.5, 0], musloD: [-1.1, 0, -0.2], canillaD: [1.5, 0, 0], musloI: [-0.2, 0, 0.3], canillaI: [0.95, 0, 0], ...D([-0.75, 0.1, -0.75]), ...I([0.35, 0.2, 0.95]) }]]),
        lanza: (u) => claves(u, [[0, { cadera: [0.1, -0.4, 0], torso: [0.1, -0.5, 0], ...D([-0.9, 0.2, 0]) }], [0.15, { cadera: [0.25, 0.7, 0], torso: [0.45, 0.85, 0], cabeza: [-0.35, -1, 0], ...D([0.15, 0.15, 1]), ...I([0.7, -0.2, -0.75]), musloI: [-0.95, 0, 0], canillaI: [0.9, 0, 0], musloD: [0.75, 0, 0], canillaD: [0.3, 0, 0], z: 0.3 }]], 0.3),
        caza: () => suma(listo, { torso: [0, -0.2, 0], cabeza: [-0.1, 0.1, 0], ...D([-0.35, -0.55, 0.75], [-0.1, 0.3, 0.95]), ...I([0.5, -0.75, -0.35], [-0.4, -0.5, -0.5]) }),
        vuelve: () => suma(listo, { torso: [-0.05, -0.35, 0], cabeza: [-0.15, 0.25, 0], ...D([-0.75, 0.55, 0.35], [-0.45, 0.85, 0.3]), ...I([0.5, -0.75, -0.35], [-0.4, -0.5, -0.5]) }),
        sale: (u) => claves(u, [[0, { ...ABIERTO, torso: [-0.3, -0.75, 0], cabeza: [0, 0.6, 0], ...D([-0.6, 0.7, -0.55]), z: -0.22 }], [0.3, suma(listo, { torso: [0, 0.1, 0], cabeza: [0.2, 0, 0], ...D([-0.3, -0.2, 0.9], [0.1, 0.6, 0.75]), ...I([0.5, -0.8, 0]) })]], 0.3),
      }; }
    // Las dos manos juntas frente al pecho con una hebra entre los dedos; las separa y las agujas se abren detrás. Al final cierra el puño y caen.
    case 'hilandera': { const junta: Postura = { ...D([-0.55, -0.45, 0.7], [0.72, 0.42, 0.55]), ...I([0.55, -0.45, 0.7], [-0.72, 0.42, 0.55]) };
      return {
        prepara: (u, t) => ({ ...CUELGA, y: 0.55 * suave(0.2, 0.9, u) + 0.03 * Math.sin(t * 3), ...claves(u, [[0, { torso: [0.1, 0, 0], cabeza: [0.3, 0, 0], ...D([-0.4, -0.85, 0.3]), ...I([0.4, -0.85, 0.3]) }], [0.16, { torso: [0.15, 0, 0], cabeza: [0.5, 0, 0], ...junta }], [0.66, { torso: [-0.05, 0, 0], cabeza: [0.05, 0, 0], ...D([-0.75, -0.35, 0.55], [-0.15, 0.75, 0.65]), ...I([0.75, -0.35, 0.55], [0.15, 0.75, 0.65]) }]], 0.2) }),
        cierra: (u, t) => ({ ...CUELGA, y: 0.6 + 0.4 * u + 0.03 * Math.sin(t * 3), ...claves(u, [[0, { torso: [0, 0, 0], ...D([-0.75, -0.35, 0.55], [-0.15, 0.75, 0.65]), ...I([0.75, -0.35, 0.55], [0.15, 0.75, 0.65]) }], [0.08, { torso: [-0.32, 0, 0], cabeza: [-0.3, 0, 0], ...D([-0.95, 0.35, 0.1], [-0.75, 0.75, 0.15]), ...I([0.95, 0.35, 0.1], [0.75, 0.75, 0.15]) }]], 0.24) }),
        quieto: (u, t) => ({ ...CUELGA, y: 1 + 0.02 * Math.sin(t * 2), ...claves(u, [[0, { torso: [-0.1, 0, 0], cabeza: [0.3, 0, 0], ...D([-0.75, 0.5, 0.45], [-0.5, 0.85, 0.3]), ...I([0.75, 0.5, 0.45], [0.5, 0.85, 0.3]) }], [0.66, { torso: [0.08, -0.25, tiembla(t, 0.012)], cabeza: [0.12, 0.15, 0], ...D([-0.5, -0.8, -0.1]), ...I([0.45, 0.05, 0.9], [-0.25, 0.85, 0.5]) }]], 0.1) }), // el puño en alto, temblando
        sale: (u) => ({ ...(u < 0.5 ? CUELGA : ABIERTO), y: 1 - suave(0.3, 0.9, u), torso: [0.35 * (1 - u), 0, 0], cabeza: [0.35, 0, 0], ...D([-0.35, -0.5, 0.75], [0.95, 0.2, 0.25]), ...I([0.35, -0.5, 0.75], [-0.95, 0.3, 0.35]) }),
      }; }
    // Ampara la llama con la mano, levanta el farol y da la vuelta encendiendo todo. Toma aire. Sopla.
    case 'veladora': { const ampara: Postura = { torso: [0.3, 0.1, 0], cabeza: [0.45, 0, 0.08], ...D([-0.35, -0.35, 0.85], [0.35, 0.25, 0.9]), ...I([0.4, -0.35, 0.8], [-0.55, 0.45, 0.7]) };
      return {
        prepara: (u, t) => suma(ABIERTO, claves(u, [[0, suma(ampara, { torso: [0.1, 0, 0], cabeza: [0.2, 0, 0] })], [0.18, ampara], [0.68, suma(ampara, { torso: [0.12, 0, tiembla(t, 0.006)], cabeza: [-0.05, 0, 0] })]], 0.22)),
        ronda: (u) => ({ ...ABIERTO, cadera: [0, TAU * suave(0.05, 0.8, u), 0], torso: [-0.22, 0, 0], cabeza: [-0.4, 0, 0], ...D([-0.3, 1, 0.25]), ...I([0.95, 0.15, 0.2], [0.8, 0.45, 0.35]), y: 0.12 * Math.sin(Math.PI * u) }),
        quieto: (u) => ({ ...ABIERTO, torso: [-0.3 * suave(0, 0.7, u), 0.15, 0], cabeza: [-0.2 * suave(0, 0.7, u), -0.1, 0], ...D([-0.4, -0.3, 0.85], [0.2, 0.35, 0.9]), ...I([0.5, -0.1, 0.75], [-0.55, 0.65, 0.45]) }),
        sale: () => ({ ...HONDO, torso: [0.6, -0.2, 0], cabeza: [-0.45, 0.1, 0], ...D([-0.75, -0.3, -0.55]), ...I([0.35, 0.25, 1]), z: 0.15 }),
      }; }
  }
}
const HECHOS: Partial<Record<ClaseId, Partial<Record<Fase, Papel>>>> = {};
/** La pose de una fase. `u`: por dónde va, de 0 a 1; `t`: segundos desde que empezó todo; `i`: qué pasada es. Null si esa fase no es suya. */
export function actuar(c: ClaseId, f: Fase, u: number, t = 0, i = 0): Postura | null { const l = (HECHOS[c] ??= papeles(c)), p = Object.hasOwn(l, f) ? l[f] : undefined; return p ? p(lim(u), t, i) : null; }
/** Cuánto pisan los pies: flotando o volando, nada. */
export const planta = (c: ClaseId, f: Fase): number => (c === 'hilandera' || f === 'vuela' || f === 'rebota' ? 0 : 1);
