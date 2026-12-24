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
const FIERRO: Rampa = { tonos: [0x232448, 0x3d4672, 0x6478a2, 0x98aecb, 0xd0e2ee, 0xffffff], mancha: 0.16, corre: [1, 0.7, 2.6] }, DORADO: Rampa = { tonos: [0x5a2426, 0x9a501e, 0xd48c22, 0xf8c444, 0xfff09a], mancha: 0.2 }, DIENTE: Rampa = { tonos: [0x6a4a58, 0xa88a78, 0xdcc498, 0xf8ecc4], mancha: 0.2 };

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
};
const viejo = typeof location !== 'undefined' && new URLSearchParams(location.search).get('elenco') === 'viejo';
/** Quién sube a escena en esta partida. */
export const ELENCO: Record<Clave, Criatura> = viejo ? CRIATURAS : { ...CRIATURAS, ...BESTIARIO };
