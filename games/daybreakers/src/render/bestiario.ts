// El bestiario: lo que vivía de noche y se quedó sin noche. Criaturas de cuento, de formas simples y con la piel pintada cuadro por cuadro (`pintor.ts`).
// Cada una ocupa el lugar de una reliquia y pelea igual que ella. `?elenco=viejo` en la dirección muestra las reliquias. Metros, frente hacia +Z.
import type { Clave } from '../sim/enemigos.ts';
import { v3, type V3 } from '../sim/vec.ts';
import { CRIATURAS } from './criaturas.ts';
import { bloque, en, espejo, hoz, mt } from './forja.ts';
import { F, LUZ, MAL, aZ, oc, suave, t, type Criatura } from './oficio.ts';
import { de, mancha, ruedo, type Cuadro, type Rampa } from './pintor.ts';
import type { Talla } from './talla.ts';

/** Rampas: la sombra tira al violeta y la luz al amarillo. */
const DUENDE: Rampa = { tonos: [0x152038, 0x1a3f50, 0x27644f, 0x44884a, 0x74aa48, 0xb4ca5a], mancha: 0.26 }, CARNE: Rampa = { tonos: [0x241a38, 0x463048, 0x6c4a54, 0x967060, 0xc4a07c] };
const CAPA: Rampa = { tonos: [0x14131e, 0x23222f, 0x383743, 0x55525c, 0x7a7478, 0xa89c94], mancha: 0.2, corre: [0.8, 2.6, 0.8] };
const VENDA: Rampa = { tonos: [0x4c3448, 0x86645a, 0xb8946c, 0xe0c690, 0xf8eabc], mancha: 0.25 }, CUERO: Rampa = { tonos: [0x23142a, 0x46222e, 0x743c2e, 0xa4623a, 0xd2965a], mancha: 0.5 };
const GRANATE: Rampa = { tonos: [0x2c1030, 0x5a1a3c, 0x962846, 0xcc4450, 0xec8060], mancha: 0.2, corre: [0.8, 2.2, 0.8] };
const OSEO: Rampa = { tonos: [0x3a2a4c, 0x6e5a72, 0xa8927e, 0xd8c49a, 0xf4e8c0, 0xfffbe8], mancha: 0.2 }, AZUL: Rampa = { tonos: [0x1a1a48, 0x24388a, 0x2f62c8, 0x4c98ec, 0x9cd4ff], mancha: 0.18 }, TABLA: Rampa = { tonos: [0x2c1630, 0x5a2a30, 0x8c4430, 0xb86a38, 0xe09a4e], mancha: 0.3, corre: [0.6, 5, 0.6] };
const TOGA: Rampa = { tonos: [0x1c1038, 0x34185c, 0x562484, 0x7e3aac, 0xb062d0, 0xe0a0f0], mancha: 0.16, corre: [0.8, 3, 0.8] }, HUECO: Rampa = { tonos: [0x0c0818, 0x140c26, 0x221438, 0x34205a], mancha: 0.2 };
const FIERRO: Rampa = { tonos: [0x232448, 0x3d4672, 0x6478a2, 0x98aecb, 0xd0e2ee, 0xffffff], mancha: 0.16, corre: [1, 0.7, 2.6] }, DORADO: Rampa = { tonos: [0x5a2426, 0x9a501e, 0xd48c22, 0xf8c444, 0xfff09a], mancha: 0.2 }, DIENTE: Rampa = { tonos: [0x6a4a58, 0xa88a78, 0xdcc498, 0xf8ecc4], mancha: 0.2 };

/** Sol bordado, de nueve por nueve. */
const SOL9 = ['....#....', '.#..#..#.', '..#####..', '..#ooo#..', '###ooo###', '..#ooo#..', '..#####..', '.#..#..#.', '....#....'];
/** Hueso largo con sus dos nudos, de `a` a `b`. */
const canilla = (x: Talla, a: V3, b: V3, r: number): void => { const q = (k: number): V3 => v3(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k); x.tubo([a, q(0.16), q(0.5), q(0.84), b], [r * 1.5, r * 1.15, r * 0.85, r * 1.15, r * 1.55], 6, { ...F, pasos: 1 }); };
/** Resto que nunca es negativo. */
const mod = (a: number, b: number): number => ((Math.floor(a) % b) + b) % b;
/** Paño de una sola cara: `f` da el punto para u (ancho) y v (de arriba abajo), de 0 a 1. */
const pano = (x: Talla, nu: number, nv: number, f: (u: number, v: number) => V3): void => { for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) x.cuad(f(i / nu, (j + 1) / nv), f((i + 1) / nu, (j + 1) / nv), f((i + 1) / nu, j / nv), f(i / nu, j / nv)); };
/** Vendas: una vuelta clara y su sombra, cada `paso` cuadros. */
const vendas = (q: Cuadro, paso = 4, tuerce = 0.5): void => { const f = Math.floor(q.y * q.k + (q.x + q.z) * q.k * tuerce); q.m = 'venda'; q.l += (((f % paso) + paso) % paso) === 0 ? -0.36 : (((f % paso) + paso) % paso) === paso - 1 ? 0.12 : 0; };

export const BESTIARIO: Partial<Record<Clave, Criatura>> = {
  enjambre: { // un duende encapotado contra el sol, con media tijera de podar en cada puño: brazos colgando y los ganchos hacia adelante
    pares: ['pierna', 'brazo', 'antebrazo', 'filo', 'oreja'], cuelga: { antebrazo: 'brazo', antebrazoS: 'brazoS', filo: 'antebrazo', filoS: 'antebrazoS', oreja: 'cabeza', orejaS: 'cabeza', ojos: 'cabeza', manto: 'torso', capa: 'torso' },
    piel: { k: 40, rampas: { duende: DUENDE, carne: CARNE, capa: CAPA, venda: VENDA, cuero: CUERO, fierro: FIERRO, dorado: DORADO, diente: DIENTE }, mano: {
      cabeza: (q) => { if (q.m !== 'duende') return; const X = Math.abs(q.x); if (q.z > 0.45 && q.y < 0.06) { q.m = 'carne'; q.l -= 0.12; } else if (q.nz > 0.1 && q.z < 0.4) { const cu = Math.hypot((X - 0.12) / 0.095, (q.y - 0.07) / 0.062); if (cu < 1) q.l = 0.03; else if (cu < 1.5 && q.y < 0.07) q.l -= 0.2; else if (Math.abs(q.y + 0.05 - X * 0.22) < 0.014 && X < 0.21) q.l = 0.02; else if (Math.abs(q.y + 0.075 - X * 0.22) < 0.013 && X < 0.17) q.l += 0.16; } if (q.y > 0.22) q.l += 0.06; if (q.z < 0.0) q.l -= 0.16; if (mancha(q.x * 13 + 3, q.y * 13, q.z * 13) > 0.76) q.l -= 0.18; },
      oreja: (q) => { const s = q.x / 0.7, m = 0.01 + 0.17 * s * s, w = 0.1 * (1 - s); if (q.nz > 0.3 && Math.abs(q.y - m) < w * 0.62 && s > 0.06 && s < 0.86) { q.m = 'carne'; q.l = 0.34 - 0.25 * s + (q.y > m ? 0.14 : -0.1); } else q.l += q.nz > 0.3 ? 0.12 : -0.06; },
      manto: (q) => { // una manta vieja echada encima: cae en punta por delante, deja libres los brazos y va rota en todo el ruedo
        if (q.ny < -0.8) { q.a = 0; return; } const a = Math.atan2(q.x, q.z + 0.06), f = Math.abs(a - 0.22), cae = f < 0.95 ? -0.04 + 0.46 * Math.pow(f / 0.95, 1.2) : f < 2.2 ? 0.42 : 0.16; if (q.y < cae + ruedo(a + 9, 8, 0.1, 1.2)) { q.a = 0; return; } if (q.y < cae + 0.1 && mancha(a * 9 + 20, q.y * 26, 3) > 0.72) { q.a = 0; return; }
        const cruza = 0.56 + 0.13 * Math.sin(a * 1.0 + 0.9), d = q.y - cruza; if (q.y > 0.745) { q.l += 0.2 * Math.sin(q.y * 62 + Math.sin(a * 2.4) * 2.2) + 0.02; if (q.y < 0.785) q.l = 0.03; return; } // el rollo del cuello
        q.l += (Math.sin(a * 5.5 + q.y * 9) > 0.35 ? 0.14 : Math.sin(a * 5.5 + q.y * 9) < -0.55 ? -0.2 : 0) + (d > 0 ? 0.08 : -0.1); if (d > -0.05 && d < 0) q.l = 0.05; else if (d >= 0 && d < 0.026) q.l += 0.24; if (q.y < cae + 0.075) q.l += 0.1; },
      capa: (q) => { if (q.y < -0.84 + ruedo(q.x + 1, 30, 0.3, 3)) { q.a = 0; return; } if (Math.hypot((q.x - 0.13) / 0.04, (q.y + 0.3) / 0.075) < 1 || Math.hypot((q.x + 0.2) / 0.03, (q.y + 0.42) / 0.05) < 1) { q.a = 0; return; } q.l += (Math.sin(q.x * 21 + q.y * 3) > 0.3 ? 0.12 : -0.12) - 0.1; },
      torso: (q) => { if (q.y > 0.22) q.l -= 0.3; if (q.y < 0.1 && q.y > 0.0) { q.m = 'cuero'; q.l += q.y > 0.075 ? 0.2 : 0; if (q.nz > 0.3 && Math.abs(q.x) < 0.055) { q.m = 'dorado'; q.l = Math.abs(q.x) < 0.025 && Math.abs(q.y - 0.05) < 0.02 ? 0.05 : 0.75; } } else if (q.y <= 0) { q.m = 'cuero'; q.l -= 0.08; } },
      pierna: (q) => { if (q.y > -0.24) { q.m = 'cuero'; q.l += q.y > -0.08 ? -0.18 : q.y < -0.215 ? -0.25 : 0; } else if (q.y > -0.43) vendas(q, 4, 0.3); else if (q.z > 0.235) { q.m = 'diente'; if (Math.abs(((q.x * 11 + 9.2) % 1) - 0.5) > 0.32) { q.m = 'duende'; q.l = 0.12; } } },
      brazo: (q) => { if (q.y > -0.1) q.l -= 0.28; }, // a la sombra de la manta
      antebrazo: (q) => { if (q.y < -0.06 && q.y > -0.3) vendas(q, 4, 0.6); else if (q.y < -0.33) { if (q.nx > 0.3 || q.nz > 0.3) { const f = Math.floor((q.y + 1) * 24); if (f % 2 === 0) q.l -= 0.24; else q.l += 0.08; } } },
      filo: (q) => { if (q.m !== 'fierro') { if (q.m === 'cuero') { const f = Math.floor(q.z * q.k + q.y * q.k * 0.5); q.l += f % 3 === 0 ? -0.3 : 0.08; } return; } const cen = Math.abs(q.nx) > 0.93; q.l += cen ? -0.1 : 0.34; if (cen && mancha(q.y * 11, q.z * 11, 5) > 0.8) { q.m = 'cuero'; q.l = 0.5; } },
    } },
    partes: () => ({
      torso: t((x) => { de(x, 'duende'); bloque(x, [[-0.12, 0.17, 0.15], [0.02, 0.24, 0.2], [0.2, 0.26, 0.23, 0, 0.03], [0.42, 0.28, 0.22, 0, 0.05], [0.62, 0.2, 0.18, 0, 0.08]], 8, 2.6); }),
      manto: t((x) => { de(x, 'capa'); bloque(x, [[-0.08, 0.3, 0.33, 0, 0.02], [0.14, 0.42, 0.41, 0, -0.02], [0.4, 0.52, 0.47, 0, -0.07], [0.62, 0.47, 0.45, 0, -0.06], [0.75, 0.31, 0.34, 0, 0.0], [0.78, 0.36, 0.38, 0, 0.03], [0.88, 0.34, 0.36, 0, 0.06], [0.95, 0.24, 0.26, 0, 0.09]], 12, 2.3); }),
      capa: t((x) => { de(x, 'capa'); pano(x, 6, 6, (u, v) => { const a = (u - 0.5) * 2; return v3(a * (0.34 + 0.12 * v), 0.02 - 0.92 * v, -0.06 - 0.12 * v + 0.18 * a * a - 0.05 * Math.cos(a * 6) * v); }); }),
      cabeza: t((x) => {
        de(x, 'duende'); bloque(x, [[-0.19, 0.07, 0.08, 0, 0.27], [-0.12, 0.15, 0.15, 0, 0.22], [0, 0.22, 0.22, 0, 0.14], [0.11, 0.27, 0.26, 0, 0.08], [0.23, 0.23, 0.25, 0, 0.0], [0.31, 0.12, 0.15, 0, -0.06]], 8, 2.8);
        x.tubo([v3(0, 0.13, 0.28), v3(0, 0.1, 0.45), v3(0, -0.02, 0.54), v3(0, -0.09, 0.52)], [[0.05, 0.05], [0.062, 0.05], [0.05, 0.045], [0.012, 0.012]], 6, { ...F, pasos: 1 }); espejo((s) => en(x, mt(s * 0.125, 0.145, 0.3, 0.3, s * 0.3, s * 0.1), () => { x.bisel = 0.025; x.recta(0, 0, 0, 0.23, 0.065, 0.13); }));
        de(x, 'diente'); espejo((s) => x.prisma(s * 0.1, -0.1, 0.33, 0.045, 0.045, 0.008, 0.008, 0.11));
      }),
      ojos: t((x) => { x.bisel = 0; x.tinte(LUZ); espejo((s) => en(x, mt(s * 0.115, 0, 0, 0, s * 0.35, s * 0.14), () => x.recta(0, 0, 0, 0.066, 0.034, 0.03))); }, 4),
      oreja: t((x) => { de(x, 'duende'); x.placa([[-0.04, -0.09], [0.18, -0.13], [0.4, -0.06], [0.56, 0.07], [0.7, 0.2], [0.48, 0.17], [0.4, 0.21], [0.3, 0.14], [0.12, 0.13], [-0.04, 0.1]], 0.05, 0.015); }),
      pierna: t((x) => { de(x, 'cuero'); x.tubo([v3(0, 0.06, 0), v3(0.05, -0.2, 0.12), v3(0.04, -0.42, 0.0), v3(0.04, -0.52, 0.02)], [[0.15, 0.16], [0.13, 0.14], [0.085, 0.09], [0.09, 0.1]], 7, { ...F, pasos: 1 }); de(x, 'duende'); en(x, mt(0.05, -0.6, 0.1), () => bloque(x, [[0, 0.12, 0.19], [0.06, 0.12, 0.18, 0, -0.01], [0.13, 0.07, 0.1, 0, -0.08]], 7, 3)); }),
      brazo: t((x) => { de(x, 'duende'); x.tubo([v3(0, 0.05, 0), v3(0.03, -0.16, -0.02), v3(0.02, -0.36, 0)], [[0.13, 0.14], [0.1, 0.105], [0.075, 0.08]], 7, { ...F, pasos: 1 }); }),
      antebrazo: t((x) => { de(x, 'duende'); x.tubo([v3(0, 0.03, 0), v3(0, -0.18, 0), v3(0, -0.34, 0)], [[0.08, 0.085], [0.105, 0.11], [0.075, 0.08]], 7, { ...F, pasos: 1 }); en(x, mt(0, -0.42, 0.01), () => { x.bisel = 0.045; x.recta(0, 0, 0, 0.17, 0.19, 0.21); }); }),
      filo: t((x) => en(x, mt(0, 0, 0, 0, -Math.PI / 2, 0), () => { // x hacia adelante, y hacia arriba
        de(x, 'fierro'); hoz(x, [[0.12, 0.02], [0.3, -0.2], [0.6, -0.24], [0.88, -0.02], [0.92, 0.32], [0.72, 0.56]], [0.13, 0.2, 0.24, 0.23, 0.17, 0], 0.075, 0.075); de(x, 'cuero'); x.tubo([v3(-0.24, 0.01, 0), v3(0.13, 0, 0)], [0.05, 0.055], 6, { ...F, pasos: 1 }); de(x, 'dorado'); x.rosca(v3(-0.34, 0.01, 0), v3(1), v3(0, 1), 0.1, 0.032, 8, 5); x.bisel = 0.02; x.recta(0.15, 0, 0, 0.06, 0.17, 0.15); aZ(x, 0.27, -0.12, 0, () => { oc(x, [[0.055, -0.07], [0.055, 0.07]], 7); });
      }), 2),
    }),
    mueve(p, e, r, paso) {
      const a = suave(e.aviso), g = e.estado === 'golpe' ? 1 : 0, rec = e.estado === 'recupera' ? Math.max(0, 1 - e.t * 2) : 0, mal = MAL(e), anda = Math.min(1, Math.hypot(e.vel.x, e.vel.z) / 4) * (1 - g), aire = e.enSuelo ? 0 : 1, c = Math.sin(paso), resp = Math.sin(r * 2.2 + e.id), k = a * (1 - g);
      const H = 0.58 - 0.05 * k - 0.08 * mal - rec * 0.06 + Math.abs(c) * 0.05 * anda + 0.008 * resp, inc = 0.66 + anda * 0.12 - k * 0.5 + (g + rec * 0.6) * 0.32 + mal * 0.2 + 0.025 * resp, cx = Math.cos(inc), sx = Math.sin(inc), gira = -c * 0.14 * anda, en3 = (x: number, y: number, z: number): [number, number, number] => [x * Math.cos(gira) + (y * sx + z * cx) * Math.sin(gira), H + y * cx - z * sx, (y * sx + z * cx) * Math.cos(gira) - x * Math.sin(gira)];
      p.torso.position.set(0, H, 0); p.torso.rotation.set(inc, gira, 0, 'YXZ'); p.capa.position.set(0, 0.68, -0.36); p.capa.rotation.set(-inc * 0.3 + anda * 0.75 + (g + aire) * 0.7 + 0.07 * Math.sin(r * 4.3 + e.id), 0, 0.05 * Math.sin(r * 2.9));
      p.cabeza.position.set(...en3(0, 0.78, 0.26)); p.cabeza.rotation.set(0.02 + k * -0.12 + g * 0.1 + mal * 0.5, (1 - a) * 0.24 * Math.sin(r * 0.8 + e.id * 2), mal * 0.3 * Math.sin(r * 5) + (1 - a) * 0.08 * Math.sin(r * 1.1 + e.id)); p.ojos.position.set(0, 0.07, 0.345); p.ojos.scale.set(1, mal ? 0.3 : 1 + 0.5 * a, 1);
      for (const s of [1, -1] as const) {
        const S = s > 0 ? '' : 'S', cae = mal * 0.7 - k * 0.45 + 0.05 * Math.sin(r * 3.1 + s); p[`oreja${S}`].position.set(s * 0.22, 0.1, 0.04); p[`oreja${S}`].rotation.set(0, s * (0.42 + anda * 0.35 + g * 0.4), -s * cae);
        const th = s * c * 0.8 * anda + aire * (s > 0 ? -0.7 : 0.35) + (g + rec) * (s > 0 ? -0.55 : 0.5); p[`pierna${S}`].position.set(s * 0.17, H + Math.max(0, -s * Math.cos(paso)) * 0.1 * anda, 0); p[`pierna${S}`].rotation.set(th, s * 0.3, 0);
        const b = p[`brazo${S}`], f = p[`antebrazo${S}`], h = p[`filo${S}`]; b.position.set(...en3(s * 0.4, 0.56, 0.04)); f.scale.x = h.scale.x = 1; // cuelgan de un brazo ya espejado
        b.rotation.set(-0.12 - s * c * 0.3 * anda - k * 2.15 - g * 1.0 - rec * 0.55 - aire * 0.5 + 0.04 * resp + mal * 0.3, 0, s * (0.4 + 0.25 * k - (g + rec * 0.7) * 0.62 + 0.03 * resp)); f.position.set(0.02, -0.36, 0); f.rotation.set(-0.62 - k * 0.55 + g * 0.35 + mal * 0.4, 0, -0.2 - 0.25 * g); h.position.set(0, -0.42, 0.02); h.rotation.set(0.5 + k * 0.7 + g * 0.35 - rec * 0.2, 0.12 - 0.3 * g, 0.28);
      }
    },
  },
  guardian: { // un caballero en los puros huesos: carga la puerta que cuidaba y pega con su llave
    pares: ['pierna'], cuelga: { alma: 'torso', cerrojo: 'torso', ojos: 'cabeza', faldon: 'torso', gola: 'torso', antebrazo: 'brazo', llave: 'antebrazo', hombro: 'brazo' },
    piel: { k: 32, rampas: { hueso: OSEO, azul: AZUL, dorado: DORADO, fierro: FIERRO, granate: GRANATE, cuero: CUERO, tabla: TABLA, hueco: HUECO }, mano: {
      torso: (q) => {
        if (q.m === 'hueso' && q.y > 0.29) { // las costillas: hueso, sombra y hueco por donde se ve el alma
          if (Math.abs(q.ny) > 0.85) { q.a = 0; return; } q.l = 0.5 + (q.l - 0.5) * 0.5; const f = mod(q.y * q.k + Math.abs(q.x) * q.k * 0.3, 7), medio = Math.abs(q.x) < 0.05; if (q.nz < 0.05) { if (f < 2) { q.m = 'hueco'; q.l = 0.3; } else q.l -= 0.12; return; } if (!medio && f < 2 && q.y < 0.92) { q.a = 0; return; } q.l += f === 6 ? 0.24 : f === 2 ? -0.26 : 0.1; if (medio && f === 0) q.l -= 0.3;
        } else if (q.m === 'cuero') { if (q.nz > 0.3 && Math.abs(q.x) < 0.11) { q.m = 'dorado'; q.l = Math.abs(q.x) < 0.05 && Math.abs(q.y - 0.02) < 0.04 ? 0.05 : 0.7; } else if (mod((q.x + 3) * 12, 3) === 0 && Math.abs(q.y - 0.02) < 0.02) { q.m = 'dorado'; q.l = 0.8; } }
      },
      gola: (q) => { if (q.y < 0.045 || q.y > 0.235) { q.m = 'dorado'; q.l += 0.12; } else q.l += (q.y - 0.12) * 0.8; },
      hombro: (q) => { if (q.m !== 'azul') return; if (q.y < -0.13 || Math.abs(q.y - 0.045) < 0.018) { q.m = 'dorado'; q.l += 0.08; } else q.l += q.y > 0.06 ? 0.1 : -0.1; },
      cabeza: (q) => {
        if (q.m === 'granate') { q.l += mod((q.z * 0.9 + q.y * 0.5 + 4) * 15, 2) ? 0.14 : -0.16; if (q.y < 0.44) q.l -= 0.2; return; }
        if (q.m === 'fierro') { if (q.z > 0.2 && q.nz > 0.2) q.l += 0.26; else if (Math.abs(q.x) < 0.03) q.l += 0.1; else q.l -= 0.16; if (q.y < -0.13) q.l += 0.2; return; }
        const X = Math.abs(q.x), S = Math.hypot((X - 0.112) / 0.08, (q.y - 0.075) / 0.085); if (q.nz > 0.1) { if (S < 1) { q.m = 'hueco'; q.l = S < 0.6 ? 0.1 : 0.45; } else if (X < 0.032 && q.y > -0.08 && q.y < 0.0) { q.m = 'hueco'; q.l = 0.2; } else if (Math.abs(q.y + 0.155) < 0.017 && X < 0.17) { q.m = 'hueco'; q.l = 0.3; } else if (q.y < -0.105 && q.y > -0.21 && X < 0.17 && mod((q.x + 2) * 32, 3) === 0) q.l -= 0.4; else if (S < 1.35) q.l -= 0.16; else q.l += 0.06; } if (q.y > 0.17) q.l -= 0.3;
      },
      faldon: (q) => { if (q.y < -0.52 + ruedo(q.x + 2, 24, 0.24, 3)) { q.a = 0; return; } q.l += 0.12 * Math.sin(q.x * 24) - 0.04; if (Math.abs(Math.abs(q.x) - 0.17) < 0.022) { q.m = 'dorado'; q.l = 0.6; } const ch = SOL9[Math.floor((-0.2 - q.y) * q.k + 4.5)]?.[Math.floor(q.x * q.k + 4.5)]; if (ch === '#' || ch === 'o') { q.m = 'dorado'; q.l = ch === 'o' ? 0.9 : 0.7; } },
      pierna: (q) => { if (q.m !== 'fierro') return; if (q.y > -0.42 && q.y < -0.37) { q.m = 'dorado'; q.l += 0.1; } else if (Math.abs(q.x - 0.04) < 0.02 && q.nz > 0.2) q.l += 0.26; },
      antebrazo: (q) => { if (q.m !== 'fierro') return; if (q.y > -0.3) { q.m = 'dorado'; q.l += 0.12; } else if (q.y < -0.44) q.l += mod((q.y + 2) * 20, 2) ? 0.1 : -0.2; },
      llave: (q) => { if (q.m === 'fierro' && mancha(q.x * 9 + 7, q.y * 9, q.z * 9) > 0.78) { q.m = 'cuero'; q.l = 0.6; } else if (q.m === 'cuero') q.l += mod(q.y * q.k, 3) === 0 ? -0.3 : 0.08; },
      escudo: (q) => { if (q.m === 'tabla') { const f = mod((q.x + 0.02) * q.k, 8); q.l += f === 0 ? -0.5 : f === 1 ? 0.16 : f === 7 ? -0.1 : 0; if (Math.abs(q.y - (mod((q.x + 0.02) * q.k / 8, 2) ? 0.2 : -0.24)) < 0.017) q.l -= 0.3; } },
    } },
    partes: () => ({
      pierna: t((x) => { de(x, 'hueso'); canilla(x, v3(0, 0, 0), v3(0.05, -0.42, 0.1), 0.075); de(x, 'fierro'); x.tubo([v3(0.05, -0.36, 0.1), v3(0.05, -0.48, 0.1), v3(0.04, -0.7, 0.0), v3(0.04, -0.86, 0.02)], [[0.13, 0.14], [0.155, 0.17], [0.12, 0.13], [0.13, 0.15]], 7, { ...F, pasos: 1 }); en(x, mt(0.05, -0.98, 0.1), () => bloque(x, [[0, 0.16, 0.28, 0, 0.02], [0.08, 0.16, 0.27, 0, 0.0], [0.2, 0.1, 0.13, 0, -0.12]], 7, 2.8)); }),
      torso: t((x) => {
        de(x, 'hueso'); bloque(x, [[-0.1, 0.13, 0.11], [0, 0.27, 0.17], [0.09, 0.2, 0.13]], 8, 2.6); x.tubo([v3(0, 0.05, -0.04), v3(0, 0.28, -0.08)], [0.075, 0.07], 6, { ...F, pasos: 1 });
        bloque(x, [[0.3, 0.27, 0.2], [0.48, 0.39, 0.28], [0.74, 0.44, 0.31], [0.94, 0.38, 0.27], [1.04, 0.2, 0.16]], 10, 2.5); de(x, 'cuero'); bloque(x, [[-0.05, 0.3, 0.2], [0.09, 0.3, 0.2]], 8, 2.6);
      }),
      gola: t((x) => { de(x, 'azul'); bloque(x, [[0, 0.45, 0.33], [0.1, 0.43, 0.31], [0.22, 0.28, 0.24], [0.28, 0.2, 0.19]], 8, 2.6); }),
      alma: t((x) => { x.tinte(LUZ); oc(x, [[0.01, -0.26], [0.13, -0.06], [0.1, 0.12], [0.01, 0.32]], 6); }, 4),
      cerrojo: t((x) => en(x, mt(0, 0.62, -0.36, 0.05, Math.PI, 0), () => { de(x, 'dorado'); x.bisel = 0.04; x.placa([[-0.24, -0.3], [0.24, -0.3], [0.32, 0.08], [0.2, 0.32], [-0.2, 0.32], [-0.32, 0.08]], 0.16, 0.05); de(x, 'hueco'); aZ(x, 0, 0.09, 0.06, () => { oc(x, [[0.09, 0], [0.09, 0.05]], 8); }); x.placa([[-0.09, -0.2], [0.09, -0.2], [0.04, 0.06], [-0.04, 0.06]], 0.06, 0.01, 0.08); }), 1),
      cabeza: t((x) => {
        de(x, 'hueso'); bloque(x, [[-0.26, 0.13, 0.13, 0, 0.1], [-0.15, 0.19, 0.19, 0, 0.07], [-0.03, 0.2, 0.2, 0, 0.05], [0.08, 0.26, 0.24, 0, 0.01], [0.24, 0.25, 0.24, 0, -0.01], [0.33, 0.12, 0.12, 0, -0.03]], 9, 2.7);
        de(x, 'fierro'); bloque(x, [[0.17, 0.31, 0.31, 0, -0.03], [0.28, 0.31, 0.31, 0, -0.03], [0.41, 0.24, 0.25, 0, -0.04], [0.48, 0.09, 0.1, 0, -0.05]], 9, 2.5); x.bisel = 0.02; en(x, mt(0, 0.2, 0.25, 0.1), () => x.recta(0, 0, 0, 0.52, 0.07, 0.09));
        espejo((s) => { x.bisel = 0.015; en(x, mt(s * 0.275, 0.02, -0.06, 0, s * 0.05, 0), () => { x.recta(0, 0, 0, 0.04, 0.36, 0.34); x.recta(0, -0.06, 0.2, 0.045, 0.24, 0.1); }); });
        de(x, 'granate'); en(x, mt(0, 0, 0, 0, -Math.PI / 2, 0), () => x.placa([[0.22, 0.38], [0.28, 0.54], [0.14, 0.7], [-0.12, 0.74], [-0.36, 0.6], [-0.5, 0.32], [-0.48, 0.0], [-0.36, 0.06], [-0.32, 0.34], [-0.08, 0.47]], 0.12, 0.03));
      }),
      ojos: t((x) => { x.bisel = 0; x.tinte(LUZ); espejo((s) => x.recta(s * 0.112, 0, 0, 0.06, 0.06, 0.03)); }, 4),
      faldon: t((x) => { de(x, 'granate'); pano(x, 4, 4, (u, v) => v3((u - 0.5) * 0.4, -0.58 * v, 0.02 + 0.05 * Math.sin(v * 3) - 0.12 * (u - 0.5) * (u - 0.5))); }),
      hombro: t((x) => { de(x, 'azul'); bloque(x, [[-0.17, 0.27, 0.27], [-0.05, 0.3, 0.29], [0.1, 0.25, 0.25, -0.02, 0], [0.2, 0.11, 0.12, -0.04, 0]], 8, 2.5); de(x, 'dorado'); oc(x, [[0.055, 0], [0.01, 0.17]], 6, -0.02, 0.19, 0); }),
      brazo: t((x) => { de(x, 'hueso'); canilla(x, v3(0, 0, 0), v3(0.06, -0.5, 0), 0.07); }),
      antebrazo: t((x) => { de(x, 'hueso'); canilla(x, v3(0, 0, 0), v3(0, -0.36, 0), 0.06); de(x, 'fierro'); x.tubo([v3(0, -0.24, 0), v3(0, -0.46, 0)], [[0.15, 0.15], [0.1, 0.11]], 7, { ...F, pasos: 1 }); x.bisel = 0.05; x.recta(0, -0.55, 0.01, 0.21, 0.21, 0.24); }),
      llave: t((x) => { // y hacia arriba: el anillo abajo, los dientes arriba
        de(x, 'fierro'); x.tubo([v3(0, -0.24, 0), v3(0, 1.12, 0)], [0.065, 0.07], 7, { ...F, pasos: 1 }); de(x, 'cuero'); x.tubo([v3(0, -0.14, 0), v3(0, 0.22, 0)], [0.082, 0.082], 7, { ...F, pasos: 1 }); de(x, 'dorado'); x.rosca(v3(0, -0.44, 0), v3(0, 0, 1), v3(0, 1), 0.2, 0.06, 9, 6); oc(x, [[0.11, 0.26], [0.13, 0.31], [0.11, 0.36]], 7); oc(x, [[0.1, 1.08], [0.12, 1.14], [0.01, 1.26]], 7);
        de(x, 'fierro'); en(x, mt(0, 0, 0), () => x.placa([[0.04, 0.54], [0.48, 0.54], [0.48, 0.67], [0.3, 0.67], [0.3, 0.75], [0.52, 0.75], [0.52, 0.87], [0.28, 0.87], [0.28, 0.94], [0.48, 0.94], [0.48, 1.07], [0.04, 1.07]], 0.16, 0.03));
      }, 2),
      escudo: t((x) => {
        const k: [number, number][] = [[-0.62, -0.92], [0.6, -0.96], [0.66, 0.5], [0.4, 0.88], [0.04, 1.08], [-0.36, 0.9], [-0.64, 0.56]]; de(x, 'fierro'); x.placa(k, 0.2, 0.06); de(x, 'tabla'); x.placa(k.map(([a, b]) => [a * 0.83, b * 0.87] as [number, number]), 0.28, 0.03); de(x, 'fierro'); x.bisel = 0.03; x.recta(0, -0.52, 0.15, 1.2, 0.15, 0.08).recta(0, 0.42, 0.15, 1.2, 0.15, 0.08);
        de(x, 'dorado'); for (const y of [-0.52, 0.42]) for (const px of [-0.46, 0, 0.46]) x.remache(v3(px, y, 0.19), v3(0, 0, 1), 0.055); aZ(x, 0.02, -0.04, 0.15, () => { oc(x, [[0.22, 0], [0.22, 0.06], [0.14, 0.12], [0.01, 0.13]], 8); }); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; en(x, mt(0.02 + Math.sin(a) * 0.23, -0.04 + Math.cos(a) * 0.23, 0.17, 0, 0, -a), () => x.placa([[-0.07, 0], [0.07, 0], [0, i % 2 ? 0.12 : 0.2]], 0.05, 0.01)); }
      }),
      brazoI: t((x) => { de(x, 'hueso'); canilla(x, v3(0, 0, 0), v3(-0.08, -0.42, 0.16), 0.07); canilla(x, v3(-0.08, -0.42, 0.16), v3(0.02, -0.4, 0.56), 0.06); de(x, 'azul'); en(x, mt(0, 0.05, 0, 0, 0, 0.35), () => { bloque(x, [[-0.17, 0.27, 0.27], [-0.05, 0.3, 0.29], [0.1, 0.25, 0.25], [0.2, 0.11, 0.12]], 8, 2.5); de(x, 'dorado'); oc(x, [[0.055, 0], [0.01, 0.17]], 6, 0, 0.19, 0); }); }),
    }),
    mueve(p, e, r, paso) {
      const a = suave(e.aviso), mal = MAL(e), cae = e.estado === 'recupera' ? Math.max(0, 1 - e.t * 1.2) : 0, anda = Math.min(1, Math.hypot(e.vel.x, e.vel.z) / 3), aire = e.enSuelo ? 0 : 1, w = paso * 0.55, c = Math.sin(w), resp = 0.02 * Math.sin(r * 1.7 + e.id), H = 0.98 - a * 0.04 - cae * 0.16 - mal * 0.12 + Math.abs(c) * 0.06 * anda + resp * 0.5, inc = 0.12 + anda * 0.06 - a * 0.26 + cae * 0.44 + mal * 0.22, lado = c * 0.06 * anda;
      const cx = Math.cos(inc), sx = Math.sin(inc), en3 = (x: number, y: number, z: number): [number, number, number] => [x * Math.cos(lado) - y * Math.sin(lado), H + y * cx - z * sx + x * Math.sin(lado), y * sx + z * cx];
      for (const [n, s] of [['pierna', 1], ['piernaS', -1]] as const) { p[n].position.set(s * 0.21, H + Math.max(0, s * Math.cos(w)) * 0.12 * anda, 0); p[n].rotation.set(-s * c * 0.45 * anda + aire * s * 0.35 - cae * 0.1, s * 0.2, 0); }
      p.torso.position.set(0, H, 0); p.torso.rotation.set(inc, 0, lado); p.gola.position.set(0, 0.86, 0); p.faldon.position.set(0, 0, 0.2); p.faldon.rotation.set(-inc - 0.05 + anda * 0.12 * c + aire * 0.6 + 0.04 * Math.sin(r * 2.7), 0, 0); p.alma.position.set(0, 0.62, 0.02); p.alma.scale.set(1 + a * 0.5, (mal ? 0.5 : 1) + a * 0.4 + 0.1 * Math.sin(r * 9), 1 + a * 0.5);
      p.cabeza.position.set(...en3(0, 1.41 + resp, 0.1)); p.cabeza.scale.setScalar(1.24); p.cabeza.rotation.set(-inc * 0.4 + a * 0.12 + cae * 0.3 + mal * 0.45, 0.22 * Math.sin(r * 0.8 + e.id) * (1 - a), mal * 0.2 * Math.sin(r * 4)); p.ojos.position.set(0, 0.07, 0.225); p.ojos.scale.setScalar(mal ? 0.4 : 1 + a * 0.4);
      p.brazo.position.set(...en3(0.5, 1.02 + resp * 1.4 + a * 0.1, 0)); p.brazo.rotation.set(0.1 - a * 2.3 - cae * 0.75 - c * 0.35 * anda - aire * 0.6 + mal * 0.2, 0, 0.32 + a * 0.12 - cae * 0.2); p.hombro.scale.setScalar(1.12); p.hombro.position.set(0.04, 0.06, 0); p.hombro.rotation.set(a * 1.1, 0, -0.35 - a * 0.1); p.antebrazo.position.set(0.06, -0.5, 0); p.antebrazo.rotation.set(-1.55 + a * 0.9 + cae * 1.2, 0, -0.1 - 0.1 * a); p.llave.position.set(0, -0.55, 0.02); p.llave.rotation.set(1.05 + a * 1.2 + cae * 1.6 - mal * 0.3, 0, -0.42 * (1 - a) - 0.1);
      p.brazoI.position.set(...en3(-0.5, 1.02 + resp * 1.4, 0)); p.brazoI.rotation.set(0.05 - a * 0.15 + mal * 0.2, -0.15 - cae * 0.4, lado); p.escudo.scale.setScalar(0.92); p.escudo.position.set(-0.58 - cae * 0.4 - mal * 0.36 - a * 0.1, H + 0.04 + a * 0.2 + resp * 1.5 - cae * 0.1, 0.72 + a * 0.05 - cae * 0.2); p.escudo.rotation.set(-0.06 - a * 0.16 + c * 0.03 * anda, -0.2 - cae * 0.7 - mal * 0.6, 0.05 + lado + cae * 0.2);
    },
  },
  tirador: { // un hechicero de cuento: toga, capucha en punta con dos ojos encendidos y un báculo con lupa para juntar el mediodía
    cuelga: { cristal: 'baston', chispa: 'baston', baston: 'mangaD', capa: 'toga', esclavina: 'toga', ojos: 'capucha' },
    piel: { k: 36, rampas: { toga: TOGA, dorado: DORADO, hueco: HUECO, hueso: OSEO, tabla: TABLA, cuero: CUERO, granate: GRANATE }, mano: {
      toga: (q) => {
        const an = Math.atan2(q.x, q.z); if (q.m === 'cuero') { if (q.ny > 0.5) q.l += 0.1; return; } if (q.ny < -0.8) { q.a = 0; return; } if (q.y < 0.05 + ruedo(an + 9, 9, 0.12, 1.3)) { q.a = 0; return; }
        q.l += (Math.sin(an * 8 + q.y * 1.5) > 0.4 ? 0.15 : Math.sin(an * 8 + q.y * 1.5) < -0.5 ? -0.2 : 0) + (q.y - 0.6) * 0.2; if (Math.abs(q.y - 0.29) < 0.03) { q.m = 'dorado'; q.l += 0.1; } else if (q.y > 0.255 && q.y < 0.26) q.l = 0.05;
        if (q.nz > 0.35 && Math.abs(q.x) < 0.125) { const X = Math.abs(q.x); q.m = 'granate'; q.l -= 0.02; if (X > 0.095) { q.m = 'dorado'; q.l += 0.16; } else { const ch = SOL9[mod((1.08 - q.y) * q.k, 12)]?.[Math.floor(q.x * q.k + 4.5)]; if ((ch === '#' || ch === 'o') && q.y > 0.36) { q.m = 'dorado'; q.l = ch === 'o' ? 0.9 : 0.62; } } }
        if (Math.abs(q.y - 0.78) < 0.035) { q.m = 'cuero'; q.l += 0.1; if (q.nz > 0.3 && Math.abs(q.x) < 0.05) { q.m = 'dorado'; q.l = 0.8; } }
      },
      esclavina: (q) => { // el paño que va sobre los hombros: tapa de dónde salen las mangas
        if (q.ny < -0.8) { q.a = 0; return; } const an = Math.atan2(q.x, q.z), baja = 0.05 * Math.cos(an * 2); if (q.y < -0.12 - baja + ruedo(an + 9, 10, 0.07, 1.4)) { q.a = 0; return; } const f = Math.sin(an * 9 + q.y * 3); q.l += f > 0.45 ? 0.16 : f < -0.5 ? -0.2 : 0; const h = q.y + 0.12 + baja; if (h > 0.065 && h < 0.115) { q.m = 'dorado'; q.l += 0.12; } if (q.y > 0.27) q.l -= 0.24;
        if (q.nz > 0.3 && Math.hypot(q.x, q.y - 0.2) < 0.062) { q.m = 'dorado'; q.l = Math.hypot(q.x, q.y - 0.2) < 0.03 ? 0.98 : 0.6; } },
      capa: (q) => { if (q.y < -0.92 + ruedo(q.x + 1, 24, 0.3, 3)) { q.a = 0; return; } q.l += (Math.sin(q.x * 18 + q.y * 3) > 0.2 ? 0.08 : -0.12) - 0.1; if (q.y > -0.68 && q.y < -0.63) { q.m = 'dorado'; q.l += 0.1; } },
      capucha: (q) => { if (q.m !== 'toga') return; if (q.nz > 0.1 && q.z > 0.08 && q.y < 0.3) { const S = Math.hypot(q.x / 0.225, (q.y - 0.0) / 0.215); if (S < 1) { q.m = 'hueco'; q.l = S > 0.8 ? 0.7 : 0.3 * S; return; } if (S < 1.2) { q.m = 'dorado'; q.l += 0.16; return; } } const pl = Math.sin(Math.atan2(q.x, q.z + 0.1) * 5 + q.y * 16); q.l += (pl > 0.5 ? 0.14 : pl < -0.65 ? -0.16 : 0) + (q.y > 0.2 ? 0.05 : -0.05); },
      mangaD: (q) => { if (q.m !== 'toga') return; if (q.y < -0.35) { q.m = 'dorado'; q.l += 0.1; } else q.l += Math.sin(q.y * 40 + q.x * 10) > 0.4 ? 0.12 : -0.04; },
      mangaI: (q) => { if (q.m !== 'toga') return; if (q.y < -0.35) { q.m = 'dorado'; q.l += 0.1; } else q.l += Math.sin(q.y * 40 + q.x * 10) > 0.4 ? 0.12 : -0.04; },
      baston: (q) => { if (q.m === 'tabla') q.l += mod(q.y * q.k * 0.5 + q.x * 30, 4) === 0 ? -0.25 : 0; },
    } },
    partes: () => ({
      toga: t((x) => { de(x, 'toga'); bloque(x, [[0.02, 0.6, 0.55], [0.2, 0.55, 0.5], [0.5, 0.44, 0.4], [0.78, 0.34, 0.3], [0.88, 0.38, 0.33], [1.1, 0.4, 0.31], [1.26, 0.3, 0.25], [1.36, 0.16, 0.16]], 12, 2.3); de(x, 'cuero'); espejo((s) => en(x, mt(s * 0.17, -0.05, 0.12, 0, s * 0.25, 0), () => bloque(x, [[0, 0.12, 0.2, 0, 0.04], [0.07, 0.12, 0.19, 0, 0.03], [0.2, 0.09, 0.11, 0, -0.04]], 7, 2.8))); }),
      esclavina: t((x) => { de(x, 'toga'); bloque(x, [[-0.18, 0.6, 0.46, 0, 0], [0.0, 0.55, 0.42, 0, 0], [0.16, 0.42, 0.34, 0, 0.01], [0.28, 0.27, 0.25, 0, 0.03], [0.34, 0.22, 0.21, 0, 0.05]], 12, 2.3); }),
      capa: t((x) => { de(x, 'toga'); pano(x, 5, 5, (u, v) => { const a = (u - 0.5) * 2; return v3(a * (0.3 + 0.24 * v), -1.0 * v, -0.04 - 0.22 * v + 0.14 * a * a); }); }),
      capucha: t((x) => {
        de(x, 'toga'); bloque(x, [[-0.3, 0.3, 0.26, 0, 0.0], [-0.18, 0.39, 0.36, 0, 0.01], [-0.02, 0.41, 0.4, 0, 0.0], [0.16, 0.38, 0.39, 0, -0.03], [0.3, 0.29, 0.32, 0, -0.09], [0.4, 0.2, 0.24, 0, -0.16]], 10, 2.4); x.tubo([v3(0, 0.33, -0.14), v3(0.02, 0.52, -0.26), v3(0.05, 0.6, -0.46), v3(0.09, 0.46, -0.66), v3(0.11, 0.24, -0.72)], [[0.22, 0.24], [0.17, 0.18], [0.12, 0.12], [0.075, 0.075], [0.025, 0.025]], 8, { ...F, pasos: 2 }); de(x, 'dorado'); oc(x, [[0.01, -0.08], [0.065, 0], [0.01, 0.08]], 4, 0.11, 0.17, -0.72);
      }),
      ojos: t((x) => { x.bisel = 0; x.tinte(LUZ); espejo((s) => x.recta(s * 0.082, 0, 0, 0.062, 0.095, 0.03)); }, 4),
      mangaD: t((x) => { de(x, 'toga'); x.tubo([v3(0, 0.12, 0), v3(0.03, -0.12, 0), v3(0.02, -0.44, 0.02)], [[0.17, 0.17], [0.16, 0.17], [0.23, 0.27]], 8, { ...F, pasos: 1 }); de(x, 'hueso'); x.bisel = 0.03; x.recta(0.02, -0.49, 0.02, 0.13, 0.15, 0.16); }),
      mangaI: t((x) => { de(x, 'toga'); x.tubo([v3(0, 0.12, 0), v3(-0.03, -0.12, 0), v3(-0.02, -0.44, 0.02)], [[0.17, 0.17], [0.16, 0.17], [0.23, 0.27]], 8, { ...F, pasos: 1 }); de(x, 'hueso'); x.bisel = 0.02; x.recta(-0.02, -0.48, 0, 0.13, 0.11, 0.08); for (const s of [-1, 0, 1]) x.recta(-0.02 + s * 0.047, -0.58, 0.01 - Math.abs(s) * 0.01, 0.034, 0.13, 0.04); }),
      baston: t((x) => { // y hacia arriba; el puño va en el origen
        de(x, 'tabla'); x.tubo([v3(0, -0.95, 0), v3(0.02, -0.4, 0), v3(-0.015, 0.2, 0), v3(0, 0.72, 0)], [0.034, 0.044, 0.04, 0.05], 6, { ...F, pasos: 1 }); de(x, 'dorado'); oc(x, [[0.05, 0.66], [0.08, 0.71], [0.05, 0.77]], 7); hoz(x, [[0.0, 0.74], [0.3, 0.84], [0.42, 1.12], [0.28, 1.4], [0.02, 1.48]], [0.1, 0.14, 0.14, 0.11, 0], 0.09, 0.03); hoz(x, [[0.02, 0.74], [-0.24, 0.84], [-0.36, 1.06]], [0.1, 0.12, 0], 0.08, 0.03);
      }),
      cristal: t((x) => { x.tinte(LUZ); aZ(x, 0.03, 1.12, 0, () => { oc(x, [[0.01, -0.07], [0.21, -0.015], [0.21, 0.015], [0.01, 0.07]], 9); }); }, 4),
      chispa: t((x) => { x.tinte(LUZ); oc(x, [[0.01, -0.12], [0.1, 0], [0.01, 0.12]], 6); }, 4),
    }),
    mueve(p, e, r) {
      const a = suave(e.aviso), mal = MAL(e), tira = e.estado === 'sigue' && e.t < 0.22 ? 1 - e.t / 0.22 : 0, resp = Math.sin(r * 1.7 + e.id), aire = e.enSuelo ? 0 : 1, H = 0.05 - mal * 0.04 + aire * 0.05, inc = 0.06 + 0.02 * resp - a * 0.16 + tira * 0.26 + mal * 0.35, alto = 1 + 0.015 * resp + aire * 0.12 - mal * 0.12;
      p.toga.position.set(0, H, 0); p.toga.rotation.set(inc, 0.05 * Math.sin(r * 0.9), 0.02 * resp); p.toga.scale.set(1 - aire * 0.08, alto, 1 - aire * 0.08); p.esclavina.position.set(0, 1.08, 0); p.esclavina.scale.set(1 + 0.02 * resp, 1 + aire * 0.25, 1 + 0.02 * resp); p.capa.position.set(0, 1.18, -0.24); p.capa.rotation.set(0.12 + aire * 0.6 + tira * 0.4 + 0.06 * Math.sin(r * 2.3), 0, 0.04 * Math.sin(r * 1.6));
      const y = 1.42 * alto, pon = (n: string, X: number, Y: number, Z: number): void => { p[n].position.set(X, H + Y * Math.cos(inc) - Z * Math.sin(inc), Y * Math.sin(inc) + Z * Math.cos(inc)); }; pon('capucha', 0, y + 0.07, 0.08); p.capucha.rotation.set(0.1 + inc * 0.4 - a * 0.1 + mal * 0.4, (1 - a) * 0.2 * Math.sin(r * 0.8 + e.id), 0.04 * resp); p.ojos.position.set(0, -0.01, 0.405); p.ojos.scale.set(1, mal ? 0.25 : 1 + a * 0.35, 1);
      pon('mangaD', 0.36, y - 0.3, 0.02); p.mangaD.rotation.set(-0.95 - a * 0.5 + tira * 0.35 + mal * 0.6, 0, 0.42 - a * 0.1); p.baston.position.set(0.02, -0.49, 0.04); p.baston.rotation.set(1.0 + a * 0.4 - tira * 0.1 - mal * 0.3 - inc, 0, -0.4 + a * 0.05); pon('mangaI', -0.36, y - 0.3, 0.02); p.mangaI.rotation.set(-0.35 - a * 1.5 + tira * 0.8 + 0.06 * resp + mal * 0.2, 0, -0.38 + a * 0.75);
      p.chispa.position.set(0.03, 1.12, 0.1 + 0.32 * a); p.chispa.rotation.y = r * 4; p.chispa.scale.setScalar(mal ? 0.01 : 0.35 + a * 1.5 + 0.12 * Math.sin(r * 11));
    },
  },
};
const viejo = typeof location !== 'undefined' && new URLSearchParams(location.search).get('elenco') === 'viejo';
/** Quién sube a escena en esta partida. */
export const ELENCO: Record<Clave, Criatura> = viejo ? CRIATURAS : { ...CRIATURAS, ...BESTIARIO };
