// Cómo se mueve el cuerpo entero de quien acompaña. No dibuja nada: recibe lo que está haciendo (corre, cae, se cuelga, tira) y devuelve una pose para `huesos.ts`.
// Tres capas: la postura de base (según dónde está), los gestos encima (cada uno mueve solo sus huesos) y la mirada. Cada personaje lo hace a su manera (`GARBO`).
// Signos: en X, negativo sube brazos y piernas hacia adelante y positivo dobla rodillas y agacha la cabeza. En Z, un brazo derecho se abre con negativo y uno izquierdo con positivo.
import type { ClaseId } from '../sim/clases.ts';
import { EST } from '../sim/pareja.ts';
import { HUESOS, brazo, type Hueso, type N3, type Postura } from './huesos.ts';

const lim = (x: number, a: number, b: number): number => Math.max(a, Math.min(b, x)), { sin, cos, PI, max, min, abs } = Math, TAU = PI * 2;
const suave = (a: number, b: number, x: number): number => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Lo que se sabe de quien se mueve. `va` y `lado`: metros por segundo hacia adelante y hacia su izquierda. */
export interface Andar { va: number; lado: number; vy: number; suelo: boolean; slide: boolean; est: number; pitch: number }
export const QUIETO: Andar = { va: 0, lado: 0, vy: 0, suelo: true, slide: false, est: 0, pitch: 0 };

/** Con qué aire se mueve cada uno. */
interface Garbo { /** Metros por ciclo de dos pasos. */ zancada: number; /** Cuánto abre las piernas y dobla la rodilla. */ abre: number; dobla: number; /** Se echa hacia adelante al correr. */ echa: number; /** Cuánto braceo y cuánto balanceo de cadera. */ bracea: number; hamaca: number; /** Saltito de más en cada paso. */ brinca: number; /** Hacia dónde gira en el segundo salto. */ gira: N3; /** Los brazos corriendo, si no solo bracea. */ corre?: Postura }
export const GARBO: Record<ClaseId, Garbo> = {
  cazador: { zancada: 4.8, abre: 1, dobla: 1.35, echa: 0.5, bracea: 0.12, hamaca: 0.06, brinca: 0, gira: [TAU, 0, 0], corre: brazo('cazador', 'D', [-0.5, -0.45, -0.75], [-0.25, -0.2, -0.95]) }, // agachado, con el sable a la rastra y la otra mano en el sombrero
  artillera: { zancada: 4, abre: 0.72, dobla: 1, echa: 0.2, bracea: 0.4, hamaca: 0.16, brinca: 0, gira: [-TAU, 0, 0] }, // un horno que corre: pisa ancho y se bambolea
  pendulo: { zancada: 4.4, abre: 0.95, dobla: 0.7, echa: 0.04, bracea: 0.85, hamaca: 0.02, brinca: 0.02, gira: [0, 0, TAU] }, // derecho como un reloj; en el aire, da la vuelta como una aguja
  hilandera: { zancada: 3, abre: 0.6, dobla: 0.8, echa: 0.24, bracea: 0.15, hamaca: 0.09, brinca: 0, gira: [0, TAU, 0], corre: { ...brazo('hilandera', 'D', [-0.85, -0.35, -0.35], [-0.8, 0.1, -0.4]), ...brazo('hilandera', 'I', [0.85, -0.35, -0.35], [0.8, 0.1, -0.4]) } }, // pasitos rápidos y los brazos abiertos: casi patina
  veladora: { zancada: 4.2, abre: 0.85, dobla: 1.2, echa: 0.22, bracea: 0.35, hamaca: 0.1, brinca: 0.16, gira: [TAU, 0, 0] }, // a los saltitos
};

type Gesto = { /** Cuánto dura. */ T: number; /** `u` va de 0 a 1; `l`: 1 o −1, para no repetir siempre el mismo lado. */ f: (u: number, l: number, k: number) => Postura; /** Vuelta entera que se suma y termina donde empezó. */ gira?: N3; /** Cuándo empieza a soltarse. */ suelta?: number };
/** Pasa por poses clave: `[momento, pose]`. Entre una y otra va rápido y después la sostiene, como un dibujo. */
const claves = (u: number, l: [number, Postura][]): Postura => { let i = 0; while (i < l.length - 1 && u >= l[i + 1][0]) i++; if (!i && u < l[0][0]) return l[0][1]; const a = l[max(0, i - 1)][1], [t, b] = l[i], f = i ? suave(t, t + 0.12, u) : 1; return mezclar(a, b, f); };
/** De una pose a otra. Un hueso que falta en una se toma en reposo. */
export function mezclar(a: Postura, b: Postura, k: number): Postura { const o: Postura = {}; for (const h of HUESOS) { const p = a[h], q = b[h]; if (p || q) o[h] = [0, 1, 2].map((i) => (p?.[i] ?? 0) + ((q?.[i] ?? 0) - (p?.[i] ?? 0)) * k) as N3; } if (a.y !== undefined || b.y !== undefined) o.y = (a.y ?? 0) + ((b.y ?? 0) - (a.y ?? 0)) * k; if (a.z !== undefined || b.z !== undefined) o.z = (a.z ?? 0) + ((b.z ?? 0) - (a.z ?? 0)) * k; return o; }

const GESTO_DE: Record<string, string> = {
  corte: 'corte', 'tajo-paso': 'corte', tajo: 'tajo', embiste: 'estocada', 'cruza-fin': 'estocada', patea: 'patada', estampa: 'patada', voladora: 'rebota', bolos: 'festeja', ejecuta: 'pisa', pisoton: 'clava', aterriza: 'cae', parry: 'cruza', desvia: 'cruza', contra: 'cruza',
  escopeta: 'escopeta', cohete: 'tiro', fuelle: 'tiro', pegote: 'lanza', salva: 'cielo', disco: 'lanza', caza: 'ataja', aguja: 'pincha', honda: 'jala', jala: 'jala', cierre: 'jala', polilla: 'suelta', vela: 'planta', circulo: 'planta', trueque: 'giro', misa: 'cielo',
  'salto-aire': 'vuelta', 'salto-pared': 'despega', bota: 'estrella', impulso: 'dash', presta: 'alza', 'presta-giro': 'giro', 'presta-frasco': 'lanza', saludo: 'saludo', carta: 'festeja', dolor: 'dolor', gracia: 'gracia',
};
/** Sucesos que llegan y no mueven el cuerpo: lo hace el estado (`EST`), o le pasan a un proyectil o a otro. */
export const SIN_GESTO: ReadonlySet<string> = new Set('ulti ulti-golpe bolido suelta-pie patada explosion revienta rebote clava aguja-clava hebra-choca cierre-fin polilla-muerde vela-fin circulo-quema misa-fin critico trepa riel surca salpica presta-fin presta-carga rescoldo reaviva'.split(' '));
export const conGesto = (t: string): boolean => Object.hasOwn(GESTO_DE, t);

/** Los gestos de un personaje. Los brazos se dicen por hacia dónde apuntan, así valen para los cinco aunque cada uno descanse distinto. */
function repertorio(c: ClaseId): Record<string, Gesto> {
  const D = (a: N3, b?: N3): Postura => brazo(c, 'D', a, b), I = (a: N3, b?: N3): Postura => brazo(c, 'I', a, b), pesada = c === 'artillera';
  const arriba = { ...D([-0.35, 1, 0.1]), ...I([0.35, 1, 0.1]) }, atras = { ...D([-0.6, -0.4, -0.8]), ...I([0.6, -0.4, -0.8]) }, bolita: Postura = { torso: [0.6, 0, 0], cabeza: [0.5, 0, 0], musloD: [-1.9, 0, 0], canillaD: [2.1, 0, 0], musloI: [-1.7, 0, 0], canillaI: [2, 0, 0], ...D([-0.4, -0.6, 0.6], [0.5, 0, 0.8]), ...I([0.4, -0.6, 0.6], [-0.5, 0, 0.8]) }, hondo: Postura = { musloD: [-1.15, 0, -0.18], canillaD: [1.75, 0, 0], musloI: [-0.75, 0, 0.18], canillaI: [1.6, 0, 0] };
  const tajoDe = (l: number, m: number): [number, Postura][] => (l > 0
    ? [[0, { cadera: [0, -0.35 * m, 0], torso: [-0.05, -0.75 * m, -0.1], ...D([-0.8, 0.55, -0.45], [-0.6, 0.8, -0.3]) }], [0.18, { cadera: [0.1, 0.4 * m, 0], torso: [0.28, 0.85 * m, 0.12], ...D([0.35, -0.1, 1], [0.95, -0.25, 0.45]) }]]
    : [[0, { cadera: [0, 0.35 * m, 0], torso: [0.2, 0.75 * m, 0.1], ...D([0.5, -0.3, 0.7], [0.95, -0.35, 0.1]) }], [0.18, { cadera: [0, -0.35 * m, 0], torso: [-0.08, -0.8 * m, -0.15], ...D([-0.75, 0.5, 0.55], [-0.9, 0.75, -0.2]) }]]) as [number, Postura][];
  return {
    corte: { T: 0.34, f: (u, l) => claves(u, tajoDe(l, 1)) }, tajo: { T: 0.62, f: (u, l) => ({ ...claves(u, tajoDe(l, 1.35)), ...hondo, z: 0.25 }) },
    estocada: { T: 0.5, f: () => ({ cadera: [0.25, -0.5, 0], torso: [0.3, -0.35, 0], cabeza: [-0.35, 0.6, 0], musloD: [-1.25, 0.3, 0], canillaD: [1.2, 0, 0], musloI: [0.85, 0, 0], canillaI: [0.35, 0, 0], ...D([-0.1, 0.1, 1]), ...I([0.6, 0.35, -0.9]), z: 0.3 }) },
    patada: { T: 0.46, suelta: 0.6, f: (u, l) => { const p = l > 0 ? (['musloD', 'canillaD', 'pieD', 'musloI', 'canillaI'] as const) : (['musloI', 'canillaI', 'pieI', 'musloD', 'canillaD'] as const), sigue: Postura = { ...D([-0.9, 0.1, -0.35]), ...I([0.9, 0.2, -0.35]), [p[3]]: [0.12, 0, 0], [p[4]]: [0.3, 0, 0] }; return claves(u, [[0, { ...sigue, cadera: [-0.1, 0, 0], torso: [0.15, 0, 0], [p[0]]: [-1.7, 0, 0], [p[1]]: [2, 0, 0] }], [0.14, { ...sigue, cadera: [-0.55, l * 0.35, 0], torso: [-0.2, 0, 0], cabeza: [0.55, 0, 0], [p[0]]: [-1.35, 0, 0], [p[1]]: [0.05, 0, 0], [p[2]]: [-0.35, 0, 0], z: 0.3 }]]); } },
    rebota: { T: 0.55, gira: [-TAU, 0, 0], f: () => ({ ...bolita, ...D([-1, 0.1, 0]), ...I([1, 0.1, 0]) }) },
    pisa: { T: 0.5, f: (u) => claves(u, [[0, { torso: [-0.2, 0, 0], musloD: [-1.7, 0, 0], canillaD: [1.7, 0, 0], ...arriba }], [0.25, { torso: [0.55, 0, 0], cabeza: [0.2, 0, 0], musloD: [-0.7, 0, 0], canillaD: [0.8, 0, 0], musloI: [-0.1, 0, 0], canillaI: [0.5, 0, 0], ...atras }]]) },
    clava: { T: 0.62, suelta: 0.55, f: () => ({ cadera: [0.35, 0.25, 0], torso: [0.65, -0.2, 0], cabeza: [-0.75, 0, 0], musloD: [-1.6, 0, -0.35], canillaD: [2.05, 0, 0], musloI: [-0.55, 0, 0.55], canillaI: [2, 0, 0], ...D([-0.35, -0.9, 0.35], [0.1, -1, 0.15]), ...I([0.7, 0.75, -0.6]) }) }, // la caída de toda la vida: una rodilla, un puño y el otro brazo atrás
    cae: { T: 0.34, suelta: 0.3, f: (_u, _l, k) => ({ torso: [0.45 * k, 0, 0], cabeza: [-0.25 * k, 0, 0], musloD: [-1.05 * k, 0, -0.15 * k], canillaD: [1.75 * k, 0, 0], musloI: [-0.9 * k, 0, 0.15 * k], canillaI: [1.65 * k, 0, 0], brazoD: [0.3 * k, 0, -0.55 * k], brazoI: [0.3 * k, 0, 0.55 * k] }) },
    cruza: { T: 0.36, suelta: 0.45, f: () => ({ cadera: [-0.12, 0, 0], torso: [-0.22, 0, 0], cabeza: [0.15, 0, 0], ...D([0.1, 0.05, 1], [0.7, 0.75, 0.35]), ...I([-0.1, -0.05, 1], [-0.7, 0.75, 0.35]), musloD: [0.35, 0, 0], canillaD: [0.45, 0, 0], musloI: [-0.55, 0, 0], canillaI: [0.7, 0, 0], z: -0.22 }) },
    escopeta: { T: 0.8, suelta: 0.86, f: (u) => claves(u, [[0, { cadera: [-0.3, 0, 0], torso: [-0.5, 0.15, 0], cabeza: [0.3, 0, 0], ...D([-0.5, 0.55, 0.7], [-0.1, 0.9, 0.45]), ...I([0.5, 0.5, 0.7], [-0.2, 0.75, 0.6]), musloD: [0.45, 0, 0], canillaD: [0.5, 0, 0], musloI: [-0.45, 0, 0], canillaI: [0.7, 0, 0], z: -0.35 }], [0.3, { torso: [0.32, -0.3, 0], cabeza: [0.4, 0, 0], ...D([-0.5, -0.8, 0.35], [0.45, -0.1, 0.9]), ...I([0.5, -0.8, -0.3], [0.5, -0.6, -0.4]) }], [0.5, { torso: [0.32, -0.2, 0], cabeza: [0.45, 0, 0], ...D([-0.5, -0.8, 0.35], [0.45, -0.1, 0.9]), ...I([0.4, -0.7, 0.5], [-0.75, 0.05, 0.65]) }], [0.74, { torso: [-0.08, 0.1, 0], cabeza: [0, 0, 0], ...D([-0.5, -0.6, 0.45], [0.3, 0.35, 0.9]), ...I([0.4, -0.7, 0.5], [-0.4, 0.3, 0.85]) }]]) }, // culatazo, se abre, dos cartuchos y se cierra de un golpe
    tiro: { T: 0.32, suelta: 0.35, f: () => ({ cadera: [-0.1, 0.2, 0], torso: [-0.28, 0.25, 0], cabeza: [0.15, -0.3, 0], ...D([-0.2, 0.15, 1], [-0.15, 0.6, 0.8]), manoD: [-0.35, 0, 0], musloD: [0.35, 0, 0], canillaD: [0.35, 0, 0], musloI: [-0.4, 0, 0], canillaI: [0.55, 0, 0], z: -0.18 }) },
    lanza: { T: 0.46, f: (u) => claves(u, [[0, { cadera: [0, -0.45, 0], torso: [-0.25, -0.75, 0], cabeza: [0, 0.8, 0], ...D([-0.7, 0.35, -0.8], [-0.2, 0.95, -0.4]), ...I([0.5, 0.35, 0.9]) }], [0.24, { cadera: [0.15, 0.4, 0], torso: [0.4, 0.7, 0], cabeza: [-0.25, -0.6, 0], ...D([0.2, 0.05, 1], [0.45, -0.35, 0.85]), ...I([0.7, -0.5, -0.6]), musloI: [-0.7, 0, 0], canillaI: [0.7, 0, 0], musloD: [0.6, 0, 0], canillaD: [0.4, 0, 0] }]]) },
    ataja: { T: 0.3, suelta: 0.3, f: () => ({ torso: [-0.12, -0.3, 0], cabeza: [-0.15, 0.2, 0], ...D([-0.45, 0.75, 0.6], [-0.1, 1, 0.3]) }) },
    pincha: { T: 0.22, suelta: 0.35, f: (_u, l) => ({ torso: [0.12, l * 0.32, 0], ...(l > 0 ? D([-0.15, 0.2, 1]) : D([-0.45, 0.35, 0.8], [0.25, 0.1, 1])) }) },
    jala: { T: 0.46, f: (u) => claves(u, [[0, { torso: [0.35, 0, 0], ...D([-0.2, 0.2, 1]), ...I([0.2, 0.2, 1]) }], [0.24, { cadera: [-0.25, 0, 0], torso: [-0.4, 0, 0], cabeza: [0.3, 0, 0], ...D([-0.85, 0, -0.6], [-0.4, 0.3, 0.85]), ...I([0.85, 0, -0.6], [0.4, 0.3, 0.85]), musloI: [-0.6, 0, 0], canillaI: [0.7, 0, 0], musloD: [0.4, 0, 0], canillaD: [0.5, 0, 0], z: -0.25 }]]) },
    suelta: { T: 0.42, f: (u) => claves(u, [[0, { torso: [0.2, 0.3, 0], ...I([0.3, -0.7, 0.5], [-0.2, 0, 1]) }], [0.2, { torso: [-0.15, -0.35, 0], cabeza: [-0.3, 0.2, 0], ...I([0.35, 0.65, 0.75], [0.2, 0.9, 0.5]) }]]) }, // como quien suelta un pájaro
    planta: { T: 0.5, suelta: 0.5, f: () => ({ ...hondo, torso: [0.6, 0.35, 0], cabeza: [-0.3, -0.2, 0], ...I([0.25, -0.75, 0.75], [0, -0.9, 0.5]), ...D([-0.8, 0.4, -0.4]) }) },
    cielo: { T: 1.1, suelta: 0.75, f: (u) => ({ cadera: [-0.1, 0, 0], torso: [-0.3, 0, 0.06 * sin(u * 40)], cabeza: [-0.55, 0, 0], ...arriba, musloD: [-0.12, 0, -0.3], canillaD: [0.25, 0, 0], musloI: [-0.12, 0, 0.3], canillaI: [0.25, 0, 0] }) },
    alza: { T: 0.6, suelta: 0.6, f: () => ({ torso: [-0.2, -0.3, 0], cabeza: [-0.35, 0.1, 0], ...I([0.25, 1, 0.3]), ...D([-0.7, -0.5, -0.4]), musloI: [-0.5, 0, 0], canillaI: [0.6, 0, 0] }) },
    giro: { T: 0.5, gira: [0, TAU, 0], f: () => ({ ...D([-1, 0.15, 0]), ...I([1, 0.15, 0]), musloD: [-0.9, 0, 0], canillaD: [1.5, 0, 0], torso: [-0.1, 0, 0] }) },
    vuelta: { T: pesada ? 0.6 : 0.5, gira: GARBO[c].gira, suelta: 0.72, f: () => (c === 'pendulo' ? { ...D([-1, 0.7, 0]), ...I([1, 0.7, 0]), musloD: [0, 0, -0.65], musloI: [0, 0, 0.65] } : c === 'hilandera' ? { torso: [-0.15, 0, 0], cabeza: [-0.2, 0, 0], ...D([-0.6, 0.9, 0], [0.1, 1, 0]), ...I([0.6, 0.9, 0], [-0.1, 1, 0]), musloD: [0.15, 0, 0], musloI: [-0.9, 0, 0], canillaI: [1.7, 0, 0] } : bolita) },
    despega: { T: 0.42, f: (_u, l) => ({ cadera: [0.15, 0, l * 0.35], torso: [-0.1, l * 0.4, 0], ...arriba, [l > 0 ? 'musloD' : 'musloI']: [0.55, 0, l * 0.25], [l > 0 ? 'musloI' : 'musloD']: [-1.4, 0, 0], [l > 0 ? 'canillaI' : 'canillaD']: [1.6, 0, 0] }) },
    estrella: { T: 0.5, f: () => ({ torso: [-0.3, 0, 0], cabeza: [-0.3, 0, 0], ...D([-0.85, 0.75, 0]), ...I([0.85, 0.75, 0]), musloD: [0.1, 0, -0.75], musloI: [0.1, 0, 0.75], canillaD: [0.35, 0, 0], canillaI: [0.35, 0, 0] }) },
    dash: { T: 0.32, suelta: 0.5, f: () => ({ cadera: [0.85, 0, 0], torso: [0.25, 0, 0], cabeza: [-0.8, 0, 0], ...atras, musloD: [0.5, 0, 0], canillaD: [0.25, 0, 0], musloI: [-0.75, 0, 0], canillaI: [1.7, 0, 0] }) },
    saludo: { T: 1.4, suelta: 0.85, f: (u) => ({ torso: [-0.1, 0, -0.12], cabeza: [-0.1, 0, 0.28 * sin(u * 16)], ...I([0.45, 0.95, 0.1], [0.55 * sin(u * 26), 1, 0.15]), y: abs(sin(u * PI * 3)) * 0.16 * (1 - u) }) },
    festeja: { T: 0.9, suelta: 0.75, f: (u) => claves(u, [[0, { ...hondo, torso: [0.45, 0, 0], ...D([-0.4, -0.8, 0.2], [-0.2, -0.3, 0.9]) }], [0.2, { torso: [-0.3, 0.2, 0], cabeza: [-0.4, 0, 0], ...D([-0.2, 1, 0.15]), ...I([0.7, -0.4, 0.2], [0.1, 0.5, 0.8]), musloI: [-1.2, 0, 0], canillaI: [1.7, 0, 0], y: 0.42 * sin(PI * lim((u - 0.2) / 0.55, 0, 1)) }]]) },
    dolor: { T: 0.4, suelta: 0.35, f: (_u, l) => ({ cadera: [0.2, l * 0.2, 0], torso: [0.5, l * 0.45, l * 0.15], cabeza: [-0.65, l * -0.3, l * 0.3], ...D([-0.5, -0.4, 0.5], [0.5, 0.2, 0.6]), ...I([0.5, -0.4, 0.5], [-0.5, 0.2, 0.6]), musloD: [-0.5, 0, 0], canillaD: [0.9, 0, 0], musloI: [-0.2, 0, 0], canillaI: [0.6, 0, 0], z: -0.15 }) },
    gracia: ({ // lo que hace cada uno cuando se aburre
      cazador: { T: 1.5, suelta: 0.85, f: (u: number) => claves(u, [[0, { torso: [0.12, 0, 0], cabeza: [0.32, 0, -0.1], ...D([-0.5, -0.7, 0.5], [-0.4, 0.2, 1]), manoD: [lim(u / 0.6, 0, 1) * TAU, 0, 0] }], [0.62, { cabeza: [-0.15, 0.2, 0.14], torso: [-0.12, 0.15, 0], ...D([-0.75, -0.2, -0.3], [-0.5, 0.9, 0.1]) }]]) }, // hace girar el sable y se lo cuelga al hombro
      artillera: { T: 1.4, suelta: 0.8, f: (u: number) => ({ torso: [0.1 * sin(u * 25), 0, 0], cabeza: [-0.12, 0, 0.22 * sin(u * 12)], brazoD: [0, 0, -0.35 - 0.25 * sin(u * 25)], brazoI: [0, 0, 0.35 + 0.25 * sin(u * 25)], musloD: [-0.9 * max(0, sin(u * 19)), 0, 0], canillaD: [1.1 * max(0, sin(u * 19)), 0, 0] }) }, // golpea el piso con el pie: que empiece de una vez
      pendulo: { T: 1.6, suelta: 0.85, f: (u: number) => ({ torso: [0.08, 0.2, 0], cabeza: [0.4, 0.35, Math.floor(u * 8) % 2 ? 0.14 : -0.14], ...I([0.35, -0.7, 0.55], [-0.5, 0.45, 0.75]) }) }, // mira la hora, y la cabeza hace tic tac
      hilandera: { T: 1.6, suelta: 0.85, f: (u: number) => ({ torso: [0.1, 0.18 * sin(u * 13), 0], cabeza: [0.25, 0, 0.15], ...D([-0.4, -0.5, 0.6], [0.35, 0.35 + 0.55 * sin(u * 13), 0.9]), ...I([0.4, -0.5, 0.6], [-0.35, 0.35 - 0.55 * sin(u * 13), 0.9]) }) }, // da unas puntadas en el aire
      veladora: { T: 1.5, suelta: 0.85, f: (u: number) => ({ cadera: [0, 0, 0.12 * sin(u * 12)], torso: [-0.05, 0, -0.18 * sin(u * 12)], cabeza: [-0.1, 0, 0.3 * sin(u * 12)], brazoD: [-0.4 * sin(u * 12), 0, -0.25], brazoI: [0.4 * sin(u * 12), 0, 0.25] }) }, // se hamaca con el farol
    } as Record<ClaseId, Gesto>)[c],
  };
}
const HECHOS: Partial<Record<ClaseId, Record<string, Gesto>>> = {};
/** Cada gesto de un personaje, para probarlos y para la vitrina. */ export const gestosDe = (c: ClaseId): Record<string, Gesto> => (HECHOS[c] ??= repertorio(c));

/** El que lleva la cuenta: guarda qué está haciendo y arma la pose de cada momento. */
export class Ademanes {
  private g: Garbo; private c: ClaseId; private t = 0; private fase = 0; private base: Postura = {}; private vivos: { id: string; q: Gesto; t: number; l: number; k: number }[] = []; private l = 1; private aire = 0; private vyAntes = 0; private antes = QUIETO; private ocio = 0; private sig = 5; private colgar: Postura; private apoyar: Postura; private abrir: Postura;
  /** Cuánto mandan los pies sobre la altura del cuerpo. */ planta = 1;
  constructor(c: ClaseId) { this.c = c; this.g = GARBO[c]; const p = (d: N3, i: N3, d2?: N3, i2?: N3): Postura => ({ ...brazo(c, 'D', d, d2), ...brazo(c, 'I', i, i2) }); this.colgar = p([-0.12, 1, 0.08], [0.12, 1, 0.08]); this.apoyar = p([-0.5, -0.5, 0.6], [0.5, -0.5, 0.6], [0, -0.7, 0.7], [0, -0.7, 0.7]); this.abrir = p([-0.95, 0.12, -0.1], [0.95, 0.12, -0.1], [-0.9, 0.35, 0.2], [0.9, 0.35, 0.2]); }
  /** Algo que acaba de hacer. `k`: con cuánta fuerza, de 0 a 1. Devuelve si le mueve el cuerpo. */
  gesto(t: string, k = 1): boolean {
    const id = GESTO_DE[t]; if (!id || (id === 'cae' && k < 0.12)) return false; this.l *= -1; this.ocio = 0; const l = id === 'despega' ? (this.antes.est === EST.pared2 ? -1 : 1) : this.l;
    this.vivos = this.vivos.filter((v) => v.id !== id && v.id !== 'gracia'); if (id === 'clava') this.vivos = this.vivos.filter((v) => v.id !== 'cae'); if (id === 'cae' && this.vivos.some((v) => v.id === 'clava')) return true; if (this.vivos.length > 3) this.vivos.shift(); this.vivos.push({ id, q: gestosDe(this.c)[id], t: 0, l, k }); return true;
  }
  /** Lo que está haciendo ahora mismo, sin contar la postura. */ get gestos(): string[] { return this.vivos.map((v) => v.id); }
  private quieta(): Postura { const t = this.t, r = sin(t * 2.2); return { cadera: [0, 0, 0.035 * sin(t * 0.9)], torso: [0.03 * r, 0.06 * sin(t * 0.6), -0.045 * sin(t * 0.9)], cabeza: [-0.03 * r, 0.22 * sin(t * 0.47) * abs(sin(t * 0.21)), 0.04 * sin(t * 0.7)], brazoD: [0.035 * r, 0, -0.03 - 0.03 * r], brazoI: [0.035 * r, 0, 0.03 + 0.03 * r] }; }
  private corrida(a: Andar): Postura {
    const G = this.g, v = Math.hypot(a.va, a.lado), k = min(1, v / 8), atras = a.va < -0.5 && abs(a.va) > abs(a.lado) * 0.6, s = sin(this.fase), c = cos(this.fase), A = G.abre * k, B = G.dobla * k, rumbo = v > 1 ? lim(Math.atan2(a.lado * (atras ? -1 : 1), abs(a.va)), -1.1, 1.1) : 0, br = G.bracea * k;
    return { cadera: [G.echa * 0.45 * k * (atras ? -0.6 : 1), rumbo * 0.75 - 0.14 * s * k, G.hamaca * s * k - lim(a.lado * 0.012, -0.16, 0.16)], torso: [G.echa * 0.55 * k * (atras ? -0.4 : 1), -rumbo * 0.6 + 0.3 * s * k, -G.hamaca * 1.1 * s * k], cabeza: [-G.echa * 0.8 * k, -rumbo * 0.15 - 0.14 * s * k, this.c === 'pendulo' ? 0.09 * Math.sign(s) * k : 0],
      musloD: [-A * s - 0.12 * k, 0, 0], canillaD: [B * max(0, c) + 0.12 * k, 0, 0], pieD: [0.25 * A * s, 0, 0], musloI: [A * s - 0.12 * k, 0, 0], canillaI: [B * max(0, -c) + 0.12 * k, 0, 0], pieI: [-0.25 * A * s, 0, 0], y: (0.05 + G.brinca) * k * abs(c),
      ...(G.corre ? mezclar({}, G.corre, k) : { brazoD: [br * s, 0, -0.08 * k], brazoI: [-br * s, 0, 0.08 * k], anteD: [-0.3 * br * max(0, -s), 0, 0], anteI: [-0.3 * br * max(0, s), 0, 0] }) };
  }
  private volando(a: Andar): Postura {
    const cae = suave(2, -14, a.vy), f = sin(this.t * 17) * cae, sube: Postura = { torso: [0.12, 0, 0], cabeza: [-0.25, 0, 0], musloD: [-1.2, 0, 0], canillaD: [1.45, 0, 0], musloI: [0.3, 0, 0], canillaI: [0.55, 0, 0], brazoD: [-0.3, 0, -0.5], brazoI: [-0.3, 0, 0.5] };
    const baja: Postura = { cadera: [0.12, 0, 0], torso: [0.1, 0, 0.05 * f], cabeza: [0.35, 0, 0], musloD: [-0.55, 0, -0.2], canillaD: [0.95, 0, 0], musloI: [0.15, 0, 0.2], canillaI: [0.75, 0, 0], ...mezclar(this.abrir, this.colgar, 0.35) }; for (const [h, z] of [['brazoD', -1], ['brazoI', 1]] as const) { const q = baja[h]!; baja[h] = [q[0] + 0.3 * f, q[1], q[2] + 0.22 * f * z]; }
    return mezclar(sube, baja, cae);
  }
  private postura(a: Andar): Postura {
    const L = a.est === EST.pared2 ? -1 : 1; switch (a.est) {
      case EST.pared: case EST.pared2: { const p = this.corrida({ ...a, lado: 0 }), m: Hueso = L > 0 ? 'brazoI' : 'brazoD', o: Hueso = L > 0 ? 'brazoD' : 'brazoI', A = this.abrir; return { ...p, cadera: [p.cadera![0], p.cadera![1], L * 0.42], torso: [p.torso![0], p.torso![1], L * -0.18], cabeza: [p.cabeza![0], 0, L * -0.22], [m]: A[m], [m.replace('brazo', 'ante')]: A[m.replace('brazo', 'ante') as Hueso], [o]: mezclar({}, A, 0.6)[o], [o.replace('brazo', 'ante')]: mezclar({}, A, 0.6)[o.replace('brazo', 'ante') as Hueso] }; } // los pies en la piedra y el cuerpo colgando hacia afuera
      case EST.riel: { const w = 0.14 * sin(this.t * 5.3) + 0.06 * sin(this.t * 11), z = lim(a.lado * 0.02, -0.3, 0.3); return { cadera: [0.12, -0.95, z + w * 0.4], torso: [0.25, 0.7, -z - w], cabeza: [-0.2, 0.25, w], musloD: [-0.75, 0, -0.32], canillaD: [1.2, 0, 0], pieD: [-0.35, 0, 0.2], musloI: [-0.6, 0, 0.42], canillaI: [1.05, 0, 0], pieI: [-0.35, 0, -0.2], ...this.abrir, manoD: [0, 0, w], manoI: [0, 0, w] }; }
      case EST.barra: { const f = lim(a.va * 0.075, -0.9, 0.9), c = lim(-a.vy * 0.05, -0.3, 0.3); return { ...this.colgar, cadera: [f * 0.35, 0, 0], torso: [-f * 0.1, 0, 0], cabeza: [-0.2, 0, 0], musloD: [f * 0.75 - 0.2 + c, 0, -0.06], canillaD: [0.35 + max(0, f) * 0.6, 0, 0], musloI: [f * 0.75 + c, 0, 0.06], canillaI: [0.55 + max(0, f) * 0.6, 0, 0] }; }
      case EST.caido: return { cadera: [-1.42, 0.2, 0], torso: [0.1, 0.1, 0.12], cabeza: [0.15, 0.5, 0.2], musloD: [-0.5, 0, -0.25], canillaD: [0.95, 0, 0], musloI: [-0.05, 0, 0.3], canillaI: [0.15, 0, 0], brazoD: [-0.3, 0, -1.25], anteD: [-0.4, 0, 0], brazoI: [-0.2, 0, 1.1], anteI: [-0.7, 0, 0], y: -0.72 }; // de espaldas, desparramado
      case EST.trepa: return { ...this.apoyar, cadera: [0.35, 0, 0], torso: [0.45, 0, 0], cabeza: [-0.7, 0, 0], musloD: [-1.75, 0, 0], canillaD: [1.8, 0, 0], musloI: [0.45, 0, 0], canillaI: [0.6, 0, 0] };
      case EST.pisoton: return { cadera: [0.1, 0, 0], torso: [0.25, 0, 0], cabeza: [0.45, 0, 0], musloD: [-1.6, 0, 0], canillaD: [2, 0, 0], musloI: [-0.05, 0, 0], canillaI: [0.05, 0, 0], pieI: [0.3, 0, 0], ...this.colgar };
      case EST.voladora: return { cadera: [-1.25, 0, 0], torso: [0.25, 0, 0], cabeza: [0.75, 0, 0], musloD: [-0.28, 0, -0.05], canillaD: [0, 0, 0], pieD: [-0.3, 0, 0], musloI: [-0.2, 0, 0.05], canillaI: [0, 0, 0], pieI: [-0.3, 0, 0], ...this.abrir, y: 0.25 };
      case EST.carga: { const q = this.volando(a), w = 0.05 * sin(this.t * 55); return { ...(a.suelo ? this.corrida(a) : q), torso: [0.5, 0, w], cabeza: [-0.45, 0, -w], musloD: [-1.35, 0, 0], canillaD: [2, 0, 0], ...(a.suelo ? {} : { musloI: [-1.25, 0, 0], canillaI: [2, 0, 0] }), brazoD: [0.55, 0, -0.35], brazoI: [0.55, 0, 0.35] }; } // las rodillas al pecho, temblando
    }
    if (a.slide) return { cadera: [-1.02, 0.15, 0], torso: [0.55, 0, 0], cabeza: [0.35, 0, 0], musloD: [-0.42, 0, -0.08], canillaD: [0.12, 0, 0], musloI: [-0.95, 0, 0.12], canillaI: [1.6, 0, 0], y: -0.56, z: -0.2, ...brazo(this.c, 'I', [0.7, -0.2, -0.75], [0.3, -0.75, -0.6]), brazoD: [-0.5, 0, -0.45] };
    if (!a.suelo) return this.volando(a); return Math.hypot(a.va, a.lado) > 1 ? this.corrida(a) : this.quieta();
  }
  /** Adelanta `dt` segundos y devuelve la pose. */
  paso(dt: number, a: Andar): Postura {
    this.t += dt; const v = Math.hypot(a.va, a.lado), atras = a.va < -0.5 && abs(a.va) > abs(a.lado) * 0.6, corre = a.suelo || a.est === EST.pared || a.est === EST.pared2;
    if (corre && v > 1) this.fase = (this.fase + (dt * lim(v, 3, 17) * TAU * (atras ? -1 : 1)) / this.g.zancada) % TAU; if (a.suelo && !this.antes.suelo && this.aire > 0.15 && a.est === 0) this.gesto('aterriza', lim(-this.vyAntes / 22, 0, 1)); this.aire = a.suelo ? 0 : this.aire + dt; this.vyAntes = a.suelo ? 0 : a.vy; this.antes = { ...a };
    this.ocio = a.suelo && v < 1 && !a.slide && a.est === 0 && !this.vivos.length ? this.ocio + dt : 0; if (this.ocio > this.sig) { this.gesto('gracia'); this.sig = 5 + 4 * abs(sin(this.t * 7.3)); }
    const meta = this.postura(a), k = 1 - Math.exp(-dt * (corre && v > 1 ? 26 : 16)); this.base = mezclar(this.base, meta, k); this.planta += ((a.suelo && !a.slide && a.est !== EST.caido ? 1 : 0) - this.planta) * (1 - Math.exp(-dt * 22));
    const P: Postura = {}; for (const h of HUESOS) if (this.base[h]) P[h] = [...this.base[h]!]; P.y = this.base.y ?? 0; P.z = this.base.z ?? 0; const G: N3 = [0, 0, 0];
    for (const q of this.vivos) { q.t += dt; const u = min(1, q.t / q.q.T), s = q.q.suelta ?? 0.65, w = min(1, u / 0.1) * (1 - suave(s, 1, u)), p = q.q.f(u, q.l, q.k); for (const h of HUESOS) { const r = p[h]; if (r) { const o = P[h] ?? [0, 0, 0], f = w * (corre && v > 6 && !/^(vuelta|clava|dash|giro|tajo)$/.test(q.id) && /^(muslo|canilla|pie)/.test(h) ? (q.id === 'patada' ? 0.9 : 0.25) : 1); P[h] = [o[0] + (r[0] - o[0]) * f, o[1] + (r[1] - o[1]) * f, o[2] + (r[2] - o[2]) * f]; } } if (p.y !== undefined) P.y += p.y * w; if (p.z !== undefined) P.z += p.z * w; if (q.q.gira) { const e = suave(0, 0.92, u); for (let i = 0; i < 3; i++) G[i] += q.q.gira[i] * e; } }
    this.vivos = this.vivos.filter((q) => q.t < q.q.T); // corriendo, los gestos son del torso para arriba: las piernas siguen su paso
    const m = lim(a.pitch, -1.2, 1.2), suma = (h: Hueso, i: number, x: number): void => { const o = (P[h] ??= [0, 0, 0]); o[i] += x; }; if (a.est === 0 || a.est === EST.pared || a.est === EST.pared2 || a.est === EST.riel) { suma('torso', 0, -m * 0.3); suma('cabeza', 0, -m * 0.4); suma('brazoD', 0, -m * 0.25); suma('brazoI', 0, -m * 0.25); } // mira y apunta hacia donde apunta
    if (G[0] || G[1] || G[2]) for (let i = 0; i < 3; i++) suma('cadera', i, G[i]); return P;
  }
}
