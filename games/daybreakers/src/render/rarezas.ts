// Los dos que no pelean: el ratero con su bolsa de segundos ajenos y el gato, lo único del castillo que duerme. Metros, frente hacia +Z.
import { Object3D, type Mesh } from 'three';
import { v3 } from '../sim/vec.ts';
import { bloque, en, mt } from './forja.ts';
import { aZ, F, MAL, oc, t, type Criatura } from './oficio.ts';
import { DORADO, GRANATE, HUECO, SABANA, VENDA, FIERRO, mechas, mod } from './pellejos.ts';
import { de, mancha, type Rampa } from './pintor.ts';

const GORRO: Rampa = { tonos: [0x241048, 0x3c1c78, 0x5a34b0, 0x8458dc, 0xb48cf8, 0xe4ccff], mancha: 0.14, corre: [0.8, 2.4, 0.8], canto: 0.2 }, NEGRO: Rampa = { tonos: [0x0c0a1c, 0x16142e, 0x242148, 0x383468, 0x565290, 0x8480c0], mancha: 0.14, corre: [0.8, 1.6, 0.8], canto: 0.1 }, LONA: Rampa = { tonos: [0x4a2a20, 0x8a5426, 0xc48834, 0xe8b850, 0xfce08c], mancha: 0.3, corre: [0.8, 2.2, 0.8], canto: 0.2 };
const PATA = new Object3D();
/** Un duende como los otros, sin tijeras: gorro de dormir, antifaz y una bolsa más grande que él. */
export const ratero = (D: Criatura): Criatura => {
  const { filo: _f, ...mano } = D.piel!.mano!; void _f;
  return {
    pares: D.pares!.filter((n) => n !== 'filo'), cuelga: { ...Object.fromEntries(Object.entries(D.cuelga!).filter(([n]) => !n.startsWith('filo'))), gorro: 'cabeza', luces: 'saco', aguja: 'saco' },
    piel: { k: 40, rampas: { ...D.piel!.rampas, capa: GRANATE, gorro: GORRO, lona: LONA, hueco: HUECO, dorado: DORADO, venda: VENDA, fierro: FIERRO }, mano: { ...mano,
      cabeza: (q) => { mano.cabeza(q); if (q.z < 0.43 && q.y > 0.0 && q.y < 0.135 && q.m !== 'diente') { q.m = 'hueco'; q.l = q.y > 0.118 ? 0.75 : 0.42; } },
      gorro: (q) => { if (q.m !== 'gorro') return; const s = q.y < 0.16 ? -1 : mod((q.y * 0.7 - q.z) * q.k, 9); if (s < 0) { q.m = 'venda'; q.l += 0.12 + 0.16 * Math.sin(Math.atan2(q.x, q.z) * 14); } else if (s < 4) { q.m = 'venda'; q.l += 0.04; } },
      saco: (q) => { if (q.m !== 'lona') return; q.l += (Math.sin(q.x * 13 + q.z * 5 + q.y * 3) > 0.35 ? 0.13 : -0.06); const py = q.y + 0.3, z = q.z + 0.6; if (q.nx > 0.35 && Math.abs(py) < 0.13 && Math.abs(z) < 0.14) { q.m = 'gorro'; if (Math.abs(py) > 0.1 || Math.abs(z) > 0.11) q.l = mod((py + z) * q.k, 3) === 0 ? 0.9 : 0.2; } if (mancha(q.x * 9, q.y * 9 + 3, q.z * 9) > 0.78) q.l -= 0.16; },
    } },
    partes: () => { const { filo: _q, ...p } = D.partes(); void _q; return { ...p,
      gorro: t((x) => { de(x, 'gorro'); bloque(x, [[0.12, 0.29, 0.29, 0, 0.02], [0.19, 0.3, 0.3, 0, 0.01], [0.2, 0.25, 0.25, 0, 0]], 9, 2.4); x.tubo([v3(0, 0.18, 0), v3(0, 0.42, -0.08), v3(0.04, 0.55, -0.3), v3(0.1, 0.46, -0.54), v3(0.13, 0.28, -0.66)], [0.25, 0.19, 0.13, 0.08, 0.04], 8, { ...F, pasos: 1 }); de(x, 'dorado'); en(x, mt(0.135, 0.2, -0.68), () => oc(x, [[0.01, -0.08], [0.075, -0.035], [0.075, 0.03], [0.01, 0.075]], 7)); }),
      saco: t((x) => { de(x, 'lona'); x.tubo([v3(0, 0.17, 0.1), v3(0, 0.05, 0.03), v3(-0.01, -0.03, -0.06), v3(-0.06, -0.12, -0.26), v3(-0.13, -0.27, -0.55), v3(-0.18, -0.42, -0.82), v3(-0.2, -0.48, -1.02)], [0.15, 0.065, 0.075, 0.27, 0.46, 0.39, 0.12], 9, { ...F, pasos: 1 }); de(x, 'cuero'); x.rosca(v3(0, 0.04, 0.02), v3(0, 0.75, 0.5), v3(1), 0.08, 0.025, 8, 5); }),
      aguja: t((x) => { de(x, 'dorado'); en(x, mt(-0.02, 0.1, -0.5, -0.5, 0, 0.25), () => { x.bisel = 0.02; x.placa([[-0.035, -0.2], [0.035, -0.2], [0.05, 0.28], [0.13, 0.36], [0, 0.66], [-0.13, 0.36], [-0.05, 0.28]], 0.05, 0.012); }); }),
      luces: t((x) => { x.bisel = 0; x.tinte(0xffd23a); for (const [a, b, c] of [[0.06, 0.16, 0.12], [-0.07, 0.17, 0.08], [0, 0.2, 0.05]] as const) en(x, mt(a, b, c, 0.4, a * 4, 0), () => aZ(x, 0, 0, 0, () => { oc(x, [[0.055, -0.012], [0.055, 0.012]], 7); })); }, 3) }; },
    mueve(p, e, r, paso) {
      const q = { ...p, filo: PATA as Mesh, filoS: PATA as Mesh }; D.mueve(q, e, r, paso); const mal = MAL(e), anda = Math.min(1, Math.hypot(e.vel.x, e.vel.z) / 4), aire = e.enSuelo ? 0 : 1, burla = e.enSuelo && !anda && Math.sin(r * 0.9 + e.id) > 0.2 ? 1 : 0;
      const b = p.brazo, f = p.antebrazo; b.rotation.set(-1.55 + 0.05 * Math.sin(r * 2.2), 0, 0.12); f.rotation.set(-2.25, 0, 0); const B = b.position; p.saco.position.set(B.x + 0.03, B.y + 0.31, B.z + 0.1); p.saco.rotation.set(0.16 * Math.sin(paso) * anda - aire * 0.35 + 0.03 * Math.sin(r * 2.2 + 1), 0.1, 0.04 * Math.sin(paso * 0.5) * anda); p.saco.scale.setScalar(1 + 0.02 * Math.sin(r * 9) * (1 - mal));
      if (burla) { p.brazoS.rotation.set(-2.5 + 0.3 * Math.sin(r * 11), 0, -0.5); p.antebrazoS.rotation.set(-0.5 + 0.4 * Math.sin(r * 11), 0, 0); } // saluda con la mano libre
      p.gorro.rotation.set(0.05 * Math.sin(r * 4) - anda * 0.16 + aire * 0.3, 0, 0.04 * Math.sin(r * 2.6)); p.luces.scale.setScalar(1 + 0.12 * Math.sin(r * 7));
    },
  };
};

const OJOS = (q: { x: number; y: number }): boolean => { const X = Math.abs(q.x) - 0.062, y = q.y - 0.002 - 14 * X * X; return Math.abs(X) < 0.034 && y > -0.02 && y < -0.004; };
/** Enroscado en un almohadón, con el hocico contra la cola. Es negro como la noche que falta. */
export const GATO: Criatura = {
  cuelga: { oreja: 'cabeza', orejaS: 'cabeza' }, pares: ['oreja'],
  piel: { k: 104, rampas: { noche: NEGRO, crema: SABANA, granate: GRANATE, dorado: DORADO, nariz: { tonos: [0x8a2c50, 0xd05a78, 0xf88ca0], mancha: 0 } }, mano: {
    cuerpo: (q) => { mechas(q, 0.4); q.l += 0.1; }, cola: (q) => { mechas(q, 0.4); q.l += 0.12; if (q.x > 0.17 && q.z > 0.2) { q.m = 'crema'; } },
    cabeza: (q) => { mechas(q, 0.28); q.l += 0.12; if (q.nz > 0.1) { if (OJOS(q)) { q.m = 'crema'; q.l = 0.7; } else if (Math.abs(q.x) < 0.019 - Math.max(0, -q.y - 0.036) && Math.abs(q.y + 0.036) < 0.013 && q.z > 0.1) { q.m = 'nariz'; q.l = 0.7; } else if (q.z > 0.085 && q.y < -0.028) { q.m = 'crema'; q.l -= Math.abs(q.x) < 0.006 && q.y < -0.045 ? 0.4 : 0; } } },
    oreja: (q) => { if (q.nz > 0.3 && q.y > 0 && q.y < 0.055 && Math.abs(q.x) < 0.03 - q.y * 0.45) { q.m = 'nariz'; q.l = 0.4; } }, pata: (q) => { if (q.x > -0.02) q.m = 'crema'; },
    almohadon: (q) => { if (q.m !== 'granate') return; const a = Math.atan2(q.x, q.z), r = Math.hypot(q.x, q.z); q.l += 0.1 * Math.sin(a * 8) + (Math.abs(r - 0.36) < 0.02 && q.ny > 0.5 ? 0.35 : 0); },
  } },
  partes: () => ({
    almohadon: t((x) => { de(x, 'granate'); bloque(x, [[0.0, 0.4, 0.36], [0.05, 0.5, 0.45], [0.11, 0.5, 0.45], [0.16, 0.4, 0.36]], 12, 3.4); de(x, 'dorado'); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) en(x, mt(a * 0.405, 0.08, b * 0.35), () => oc(x, [[0.01, -0.06], [0.05, -0.01], [0.03, 0.05], [0.01, 0.06]], 6)); }),
    cuerpo: t((x) => { de(x, 'noche'); const l = Array.from({ length: 8 }, (_, i) => { const a = 0.75 + (i / 7) * 4.1; return v3(Math.sin(a) * 0.17, 0.25 + 0.015 * Math.sin((i / 7) * 3.1), Math.cos(a) * 0.15); }); x.tubo(l, [0.07, 0.125, 0.145, 0.15, 0.155, 0.16, 0.15, 0.1], 9, { ...F, pasos: 1 }); }),
    cabeza: t((x) => { de(x, 'noche'); bloque(x, [[-0.095, 0.05, 0.05, 0, 0.02], [-0.06, 0.105, 0.09, 0, 0.01], [0.0, 0.135, 0.11], [0.06, 0.12, 0.1], [0.105, 0.07, 0.065, 0, -0.01]], 9, 2.6); en(x, mt(0, -0.05, 0.095), () => bloque(x, [[-0.032, 0.04, 0.03], [0, 0.055, 0.04], [0.03, 0.035, 0.025]], 7, 2.4)); }),
    oreja: t((x) => { de(x, 'noche'); x.placa([[-0.056, -0.03], [0.056, -0.03], [0.034, 0.045], [0, 0.082], [-0.034, 0.045]], 0.035, 0.008); }),
    pata: t((x) => { de(x, 'noche'); x.tubo([v3(-0.13, 0.02, -0.02), v3(-0.03, 0, 0.02), v3(0.05, -0.01, 0.02)], [0.055, 0.05, 0.045], 7, { ...F, pasos: 1 }); }),
    cola: t((x) => { de(x, 'noche'); x.tubo([v3(-0.26, 0.23, -0.02), v3(-0.31, 0.2, 0.14), v3(-0.19, 0.19, 0.29), v3(0.02, 0.19, 0.34), v3(0.2, 0.2, 0.3), v3(0.29, 0.22, 0.2)], [0.05, 0.055, 0.052, 0.048, 0.045, 0.03], 7, { ...F, pasos: 1 }); }),
  }),
  mueve(p, e, r) {
    const s = Math.sin(r * 1.5 + e.id), oye = e.golpeado < 1.2 ? Math.sin(Math.min(1, e.golpeado / 1.2) * Math.PI) : 0; p.cuerpo.scale.set(1 + 0.012 * s, 1 + 0.05 * s, 1 + 0.012 * s); p.cuerpo.position.y = -0.0125 * s;
    p.cabeza.position.set(0.13, 0.29 + oye * 0.09, 0.17); p.cabeza.rotation.set(0.1 - oye * 0.2, 0.35, -0.22 + oye * 0.2); p.pata.position.set(0.04, 0.2, 0.21); p.cola.rotation.y = 0.03 * Math.sin(r * 0.9);
    const tic = Math.sin(r * 0.7 + e.id) > 0.96 ? 0.3 * Math.sin(r * 40) : 0; for (const k of [1, -1] as const) { const o = k > 0 ? p.oreja : p.orejaS; o.position.set(k * 0.072, 0.085, 0); o.rotation.set(-0.12, k * 0.15, -k * 0.2 + (k > 0 ? tic : 0)); }
  },
};

