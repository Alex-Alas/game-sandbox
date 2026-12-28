// Lo que salió de la noche enterrada: índigo, piedra de luna y una luz que no es la del lugar. Donde las reliquias tienen filo, estas tienen silencio.
import type { Clave } from '../sim/enemigos.ts';
import { v3 } from '../sim/vec.ts';
import { bloque, en, espejo, mt, viga, vuelta } from './forja.ts';
import { F, HIERRO, HUESO, LUNA, LUNAR, LUZ, MAL, NOCHE, ORO, SOMBRA, aZ, gema, oc, pol, rapidez, suave, t, type Criatura } from './oficio.ts';
import type { Talla } from './talla.ts';

/** Contorno de una luna creciente de radio `r`, abierta hacia +X. */
const creciente = (r: number, n = 7): [number, number][] => { const o: [number, number][] = [], d = 0.42, q = 0.86, a = 58.7 * (Math.PI / 180), b = 83.4 * (Math.PI / 180); for (let i = 0; i <= n; i++) { const g = a + (i / n) * (Math.PI * 2 - 2 * a); o.push([Math.cos(g) * r, Math.sin(g) * r]); } for (let i = 1; i < n; i++) { const g = Math.PI * 2 - b - (i / n) * (Math.PI * 2 - 2 * b); o.push([(d + Math.cos(g) * q) * r, Math.sin(g) * q * r]); } return o; };
/** Capucha hueca de frente a +Z: pico hacia atrás, ribete de oro y oscuridad adentro. */
const capucha = (x: Talla, k: number, h: number): void => { bloque(x.tinte(h), [[-0.3 * k, 0.2 * k, 0.17 * k, 0, 0.02 * k], [-0.08 * k, 0.26 * k, 0.24 * k], [0.14 * k, 0.23 * k, 0.24 * k, 0, -0.02 * k], [0.32 * k, 0.11 * k, 0.15 * k, 0, -0.12 * k], [0.48 * k, 0.01, 0.015, 0, -0.3 * k]], 7, 2.3); aZ(x, 0, 0, 0.2 * k, () => { en(x, mt(0, 0, 0, 0, 0, 0), () => { oc(x.tinte(SOMBRA), [[0.17 * k, -0.04 * k], [0.165 * k, 0.045 * k]], 7); }); }); x.tinte(ORO).rosca(v3(0, 0, 0.235 * k), v3(1), v3(0, 1), 0.17 * k, 0.032 * k, 7, 4, 1.12); };
const CAPUCHAS: [number, number, number, number, number][] = [[0, 1.5, 0.14, 0, 1.2], [0.5, 1.16, 0.3, 0.5, 1.05], [-0.53, 1.08, 0.3, -0.55, 1.05], [0.24, 0.74, 0.62, 0.2, 0.95], [-0.3, 0.68, 0.6, -0.28, 0.9], [0.5, 1.34, -0.34, 1.7, 0.95], [-0.48, 1.4, -0.3, -1.8, 1]];
/** Estrella de cuatro puntas. */
const estrella = (x: Talla, r: number, X: number, Y: number, Z: number): Talla => en(x, mt(X, Y, Z), () => x.placa([[r, 0], [r * 0.24, r * 0.24], [0, r], [-r * 0.24, r * 0.24], [-r, 0], [-r * 0.24, -r * 0.24], [0, -r], [r * 0.24, -r * 0.24]], r * 0.3, r * 0.06));

export const NOCTURNAS = {
  desvelado: { // la estatua de un héroe al que le dejaron nomás la corona por cabeza. Mientras la mirás es piedra
    pares: ['brazo'],
    partes: () => ({
      manto: t((x) => { bloque(x.tinte(LUNAR), [[0, 0.46, 0.42], [0.09, 0.5, 0.46], [0.5, 0.35, 0.33], [0.95, 0.25, 0.23, 0, 0.02], [1.2, 0.3, 0.24, 0, 0.05]], 9, 2.2); vuelta(7, (a, i) => viga(x.tinte(LUNAR, i % 2 ? 0.7 : 1.12), [pol(a, 0.24, 1.0), pol(a, 0.35, 0.5), pol(a, 0.5, 0.03)], [[0.045, 0.05], [0.065, 0.06], [0.1, 0.07]], 4, pol(a, 1, 0))); x.tinte(ORO); viga(x, [v3(0, 0.94, 0.02), v3(0, 1.03, 0.03)], [[0.28, 0.26], [0.29, 0.26]], 8, v3(0, 0, 1)); x.placa([[-0.05, 0.36], [0.05, 0.36], [0.07, 0.96], [-0.07, 0.96]], 0.05, 0.01, 0.33); }),
      hombros: t((x) => { bloque(x.tinte(NOCHE), [[1.06, 0.4, 0.3, 0, 0.02], [1.3, 0.47, 0.32], [1.46, 0.3, 0.26, 0, -0.03], [1.52, 0.2, 0.2, 0, -0.03]], 8, 2.4); x.tinte(NOCHE, 0.8); for (const [px, l] of [[-0.34, 0.9], [-0.12, 1.15], [0.12, 1.02], [0.34, 0.84]] as const) viga(x, [v3(px * 0.8, 1.42, -0.2), v3(px, 1.0, -0.36), v3(px * 1.2, 1.42 - l, -0.52)], [[0.14, 0.05], [0.16, 0.045], [0.02, 0.02]], 4, v3(0, 0, 1)); x.tinte(ORO); oc(x, [[0.2, 1.48], [0.24, 1.52], [0.2, 1.57]], 8, 0, 0, -0.03); oc(x.tinte(SOMBRA), [[0.17, 1.53], [0.01, 1.56]], 8, 0, 0, -0.03); x.tinte(LUNA); for (const [a, b] of [[-0.32, 1.2], [0.28, 1.12], [0.06, 1.3], [-0.12, 1.1]] as const) estrella(x, 0.045, a, b, 0.33); }),
      brazo: t((x) => { x.tinte(LUNAR).tubo([v3(0, 0, 0), v3(0.07, -0.34, 0.02), v3(0.06, -0.62, 0.08)], [[0.1, 0.1], [0.08, 0.08], [0.06, 0.06]], 6, { ...F, pasos: 1 }); x.tinte(NOCHE).tubo([v3(0.05, -0.46, 0.05), v3(0.07, -0.78, 0.12)], [[0.09, 0.09], [0.17, 0.15]], 6, { ...F, pasos: 1 }); for (const [a, l] of [[-0.35, 0.42], [0, 0.52], [0.35, 0.44]] as const) viga(x.tinte(HUESO), [v3(0.07 + a * 0.14, -0.76, 0.12), v3(0.07 + a * 0.4, -0.98, 0.22), v3(0.07 + a * 0.42, -0.8 - l, 0.12)], [[0.035, 0.035], [0.03, 0.035], [0.004, 0.004]], 5); }),
      grieta: t((x) => { x.tinte(LUZ); viga(x, [v3(0.03, 1.38, 0.3), v3(-0.05, 1.24, 0.35), v3(0.05, 1.1, 0.33), v3(-0.01, 0.94, 0.27)], [[0.012, 0.03], [0.045, 0.04], [0.035, 0.04], [0.008, 0.03]], 4); }, 4),
      luna: t((x) => { x.tinte(LUNA).placa([[-0.27, -0.2], [0.27, -0.2], [0.38, 0.3], [0.17, 0.06], [0, 0.42], [-0.17, 0.06], [-0.38, 0.3]], 0.18, 0.05); x.recta(0, -0.24, 0, 0.6, 0.1, 0.26); }, 3),
      velo: t((x) => { x.tinte(ORO).rosca(v3(), v3(1), v3(0, 1), 0.52, 0.025, 12, 4); vuelta(6, (a, i) => estrella(x.tinte(i % 2 ? HUESO : ORO), i % 2 ? 0.07 : 0.11, Math.sin(a) * 0.52, Math.cos(a) * 0.52, 0)); }),
    }),
    mueve(p, e, r, paso) {
      const v = Math.min(1, rapidez(e) / 6), a = suave(e.aviso), g = e.estado === 'golpe' ? 1 : 0, mal = MAL(e), rec = e.estado === 'recupera' ? 1 : 0, inc = v * 0.34 + g * 0.5 - rec * 0.3 + mal * 0.4, tem = a > 0.3 && !g ? (a - 0.3) * 0.05 * Math.sin(r * 50) : 0, quieta = v < 0.05 && !g; // quieta de verdad: ni respira
      p.manto.rotation.set(inc * 0.5, 0, v * 0.05 * Math.sin(paso)); p.hombros.rotation.set(inc * 0.7, 0, v * 0.05 * Math.sin(paso)); for (const n of ['manto', 'hombros']) p[n].position.set(tem, v * 0.05 * Math.abs(Math.sin(paso)), 0); p.grieta.position.copy(p.hombros.position); p.grieta.rotation.copy(p.hombros.rotation); p.grieta.scale.set(1 + a * 1.4, 1, 1 + a * 0.06);
      const cx = Math.cos(inc * 0.7), sx = Math.sin(inc * 0.7); for (const [n, s] of [['brazo', 1], ['brazoS', -1]] as const) { p[n].position.set(s * 0.42 + tem, 1.32 * cx, 1.32 * sx + 0.02); p[n].rotation.set(v * 0.9 * (1 - g) - a * (s > 0 ? 1.7 : 1.25) - g * 1.9 + rec * 0.4 - (quieta ? (e.id % 3) * 0.12 : 0), 0, s * (0.16 + v * 0.35 + a * 0.12 - g * 0.3)); }
      p.luna.position.set(0, 1.92 * cx + (quieta ? 0 : 0.03 * Math.sin(r * 3)), 1.92 * sx + 0.02); p.luna.rotation.set(0, mal * r * 6 + g * 0.3, quieta ? 0 : 0.14 * Math.sin(r * 1.4)); p.luna.scale.setScalar(1 + a * 0.14); p.velo.position.set(0, p.luna.position.y, p.luna.position.z - 0.14); p.velo.rotation.z = quieta ? Math.floor(e.id * 1.7) : r * 0.7;
    },
  },
  coro: { // siete capuchas vacías en un solo manto, con los tubos del órgano a la espalda
    cuelga: { voces: 'capuchas' },
    partes: () => ({
      manto: t((x) => { bloque(x.tinte(NOCHE), [[0, 0.88, 0.84], [0.1, 0.94, 0.9], [0.45, 0.68, 0.66], [0.95, 0.52, 0.46], [1.34, 0.34, 0.28]], 10, 2.2); vuelta(9, (a, i) => viga(x.tinte(i % 2 ? LUNAR : NOCHE, i % 2 ? 0.62 : 1.2), [pol(a, 0.44, 1.1), pol(a, 0.68, 0.48), pol(a, 0.95, 0.02)], [[0.06, 0.06], [0.09, 0.08], [0.15, 0.09]], 4, pol(a, 1, 0)), 0.2); x.tinte(HUESO); for (const [a, h] of [[0.7, 0.3], [0.95, 0.2], [-1.3, 0.34], [-1.05, 0.22], [2.4, 0.26]] as const) { const c = pol(a, 1.0, 0); oc(x.tinte(HUESO), [[0.075, 0], [0.07, h]], 6, c.x, 0, c.z); } }),
      cirios: t((x) => { x.tinte(LUNA); for (const [a, h] of [[0.7, 0.3], [0.95, 0.2], [-1.3, 0.34], [-1.05, 0.22], [2.4, 0.26]] as const) { const c = pol(a, 1.0, 0); oc(x, [[0.01, h], [0.035, h + 0.06], [0.01, h + 0.17]], 5, c.x, 0, c.z); } }, 3),
      tubos: t((x) => { for (let i = 0; i < 7; i++) { const px = (i - 3) * 0.17, h = 2.2 - Math.abs(i - 3) * 0.2 + (i % 2) * 0.06, z = -0.42 - 0.12 * Math.cos((i - 3) * 0.4); oc(x.tinte(i % 2 ? ORO : HUESO), [[0.05, 0.6], [0.085, 0.95], [0.085, h], [0.06, h + 0.02]], 6, px, 0, z); x.bisel = 0; x.tinte(SOMBRA).recta(px, 1.62 - Math.abs(i - 3) * 0.06, z + 0.08, 0.09, 0.12, 0.03); } x.bisel = 0.03; x.tinte(HIERRO).recta(0, 1.2, -0.48, 1.3, 0.12, 0.3); }),
      capuchas: t((x) => { CAPUCHAS.forEach(([X, Y, Z, a, k], i) => en(x, mt(X, Y, Z, 0.1, a, 0.08 * Math.sin(i * 2.3)), () => capucha(x, k, i % 3 === 1 ? LUNAR : i % 3 ? NOCHE : 0x5a57b4))); }),
      voces: t((x) => { x.tinte(LUZ); CAPUCHAS.forEach(([X, Y, Z, a, k], i) => en(x, mt(X, Y, Z, 0.1, a, 0.08 * Math.sin(i * 2.3)), () => gema(x, 0.075 * k, 0.11 * k, 0, 0, 0.26 * k, 6))); }, 4),
    }),
    mueve(p, e, r) { const a = suave(e.aviso), g = e.estado === 'golpe' ? 1 : 0, mal = MAL(e), q = Math.sin(r * 1.6 + e.id), canta = g * 0.5 + 0.5 * g * Math.sin(r * 22); p.manto.scale.set(1 + 0.02 * q + a * 0.06, 1 - 0.02 * q - a * 0.05 + g * 0.06, 1 + 0.02 * q + a * 0.06); p.capuchas.position.set(0, 0.02 * q - a * 0.1 + g * 0.16, 0); p.capuchas.rotation.set(-a * 0.12 - g * 0.14 + mal * 0.35, 0.05 * Math.sin(r * 0.7 + e.id), 0.04 * Math.sin(r * 1.1 + e.id) + mal * 0.2 * Math.sin(r * 6)); p.capuchas.scale.set(1 + g * 0.06, 1 + g * 0.05, 1 + g * 0.06); p.voces.scale.setScalar(1 + 0.015 * canta); p.tubos.position.y = 0.03 * q + g * 0.1 * Math.abs(Math.sin(r * 20)); p.tubos.rotation.x = -a * 0.08; p.cirios.scale.set(1, 1 + 0.05 * Math.sin(r * 9), 1); },
  },
  nodriza: { // una media luna que hace de cuna, en andas de seis zancos. Lo que mece ya no está dormido
    cuelga: { luz: 'cuna', movil: 'cuna' },
    partes: () => ({
      patasA: t((x) => patas(x, 0)), patasB: t((x) => patas(x, 1)),
      cuna: t((x) => { en(x, mt(0, 0, 0, 0, 0, Math.PI / 2), () => { x.tinte(HUESO).placa(creciente(1.05, 9), 0.9, 0.16); x.tinte(LUNAR).placa(creciente(1.02, 9).map(([a, b]) => [a * 0.98 - 0.02, b * 0.86] as [number, number]), 1.0, 0.03); }); x.tinte(SOMBRA); for (const [a, b, q] of [[-0.42, -0.62, 0.13], [0.3, -0.76, 0.1], [0.62, -0.42, 0.09], [-0.1, -0.86, 0.07]] as const) for (const s of [1, -1]) en(x, mt(a, b, s * 0.5, s * Math.PI / 2), () => { oc(x.tinte(LUNAR, 0.7), [[q, 0], [q * 1.1, 0.03], [q * 0.8, 0.035]], 7); }); // cráteres
        viga(x.tinte(HIERRO), [v3(-0.8, 0.45, -0.3), v3(-0.72, 1.15, -0.3), v3(-0.2, 1.56, -0.1), v3(0.18, 1.42, 0)], [[0.06, 0.06], [0.05, 0.05], [0.045, 0.045], [0.02, 0.02]], 5); x.tinte(NOCHE); for (const [a, l, c] of [[-0.62, 1.5, 1], [-0.42, 1.75, 0.8], [-0.2, 1.45, 1], [0.02, 1.7, 0.8]] as const) viga(x.tinte(NOCHE, c), [v3(a, 1.36, -0.24), v3(a - 0.1, 0.8, -0.6), v3(a - 0.16, 1.36 - l, -0.68)], [[0.1, 0.04], [0.16, 0.04], [0.02, 0.02]], 4, v3(0, 0, 1)); }),
      luz: t((x) => { x.tinte(LUNA); gema(x, 0.34, 0.3, 0.05, 0.08, 0, 8); }, 3),
      movil: t((x) => { x.tinte(HIERRO); viga(x, [v3(-0.42, -0.16, 0), v3(0, -0.1, 0), v3(0.42, -0.16, 0)], [[0.02, 0.02], [0.025, 0.025], [0.02, 0.02]], 4); for (const [a, h, q] of [[-0.42, 0.42, 0.13], [0, 0.3, 0.17], [0.42, 0.5, 0.12]] as const) { viga(x.tinte(HIERRO), [v3(a, -0.12, 0), v3(a, -h, 0)], [[0.012, 0.012], [0.012, 0.012]], 4); estrella(x.tinte(ORO), q, a, -h - q * 0.8, 0); } }),
      farol: t((x) => { vuelta(6, (a) => gema(x.tinte(LUZ), 0.07, 0.12, Math.sin(a + 0.5) * 0.3, 2.3, Math.cos(a + 0.5) * 0.3, 5)); }, 4),
    }),
    mueve(p, e, r, paso) { const v = Math.min(1, rapidez(e) / 4), a = suave(e.aviso), mal = MAL(e), m = Math.sin(r * (1.5 + a * 5)) * (0.12 + a * 0.24) + mal * 0.4, c = Math.sin(paso * 0.9) * v; p.patasA.rotation.set(c * 0.07, c * 0.12, 0); p.patasB.rotation.set(-c * 0.07, -c * 0.12, 0); p.patasA.position.y = Math.max(0, c) * 0.12; p.patasB.position.y = Math.max(0, -c) * 0.12; p.cuna.position.set(0, 3.1 + 0.04 * Math.sin(r * 1.7) - a * 0.12 + Math.abs(c) * 0.06, 0); p.cuna.rotation.set(0.05 * Math.sin(r * 1.1), 0.5, m); p.luz.scale.setScalar(1 + 0.07 * Math.sin(r * 2.6) + a * 0.5); p.movil.position.set(0.18, 1.42, 0); p.movil.rotation.set(0, r * 0.8, -m * 1.3); p.farol.scale.set(1, 1, 1); },
  },
} satisfies Partial<Record<Clave, Criatura>>;
/** Tres zancos de los seis: la mitad `k`. */
function patas(x: Talla, k: number): void {
  if (!k) { bloque(x.tinte(NOCHE), [[1.98, 0.12, 0.12], [2.16, 0.34, 0.34], [2.36, 0.4, 0.4], [2.5, 0.2, 0.2]], 8, 2.2); oc(x.tinte(ORO), [[0.4, 2.2], [0.45, 2.25], [0.4, 2.31]], 8); }
  vuelta(3, (a) => { const c = pol(a, 1.12, 2.92); viga(x.tinte(HIERRO), [pol(a, 0.26, 2.26), pol(a, 0.7, 2.74), c], [[0.09, 0.09], [0.07, 0.07], [0.07, 0.07]], 5); viga(x.tinte(HUESO), [c, pol(a, 1.32, 1.5), pol(a, 1.2, 0.02)], [[0.08, 0.09], [0.06, 0.07], [0.008, 0.008]], 5); en(x, mt(c.x, c.y, c.z, 0, a, 0), () => x.tinte(ORO).prisma(0, -0.04, 0.02, 0.2, 0.2, 0.02, 0.02, 0.34, 0, 0.08)); espejo((s) => { const f = pol(a + s * 0.1, 1.24, 0.3); viga(x.tinte(HUESO, 0.8), [pol(a, 1.22, 0.34), f, pol(a + s * 0.16, 1.36, 0.02)], [[0.03, 0.03], [0.03, 0.03], [0.005, 0.005]], 4); }); }, 0.5 + (k * Math.PI) / 3);
}

