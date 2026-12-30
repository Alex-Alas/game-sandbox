// Los que estorban: un calamar de tinta con plumas por brazos, un semáforo que se bajó del poste, un candado con patas y un esgrimista de papel de diario.
// Lo que va a pasar se lee en el cuerpo: el calamar se hincha, el semáforo prende la roja, el candado abre el arco y el diario levanta la espada (aunque a veces mienta).
import type { Bromista } from '../sim/enemigos.ts';
import { v3 } from '../sim/vec.ts';
import { bloque, cincho, en, espejo, mt, vuelta } from './forja.ts';
import { F, LUZ, MAL, aZ, gema, oc, rapidez, suave, t, type Criatura } from './oficio.ts';
import { CUERO, DIENTE, DORADO, FIERRO, HUECO, miembro, mod } from './pellejos.ts';
import { de, type Rampa } from './pintor.ts';

const TINTA: Rampa = { tonos: [0x0c0a24, 0x1c1650, 0x34248c, 0x5c3cc8, 0x9c78f4, 0xdcc8ff], mancha: 0.14, canto: 0.5 }, CHAPA: Rampa = { tonos: [0x2c1a10, 0x6c3c10, 0xb86c10, 0xf0a818, 0xffd848, 0xfff4a8], mancha: 0.16, canto: 0.8 };
const DIARIO: Rampa = { tonos: [0x4c4450, 0x8c8484, 0xc0b8a8, 0xe8e0cc, 0xfffaec], mancha: 0.1, canto: 0.3 }, NEGRO: Rampa = { tonos: [0x0a0812, 0x16121f, 0x262032, 0x3e364c], mancha: 0.1, canto: 0.4 };
const anda = (e: { vel: { x: number; z: number } }, v = 5): number => Math.min(1, rapidez(e as never) / v);

export const BROMISTAS3D: Record<Bromista, Criatura> = {
  calamar: {
    cuelga: { ojo: 'manto', aleta: 'manto', aletaS: 'manto' }, pares: ['aleta'],
    piel: { k: 34, rampas: { tinta: TINTA, dorado: DORADO, diente: DIENTE, hueco: HUECO }, mano: { manto: (q) => { if (q.m !== 'tinta') return; if (mod(q.y * 9 + Math.atan2(q.x, q.z) * 2, 4) === 0) q.l -= 0.16; if (q.nz > 0.35 && Math.hypot((q.x + 0.15) / 0.06, (q.y - 0.62) / 0.16) < 1) q.l = 1; } } },
    partes: () => ({
      manto: t((x) => { de(x, 'tinta'); bloque(x, [[-0.16, 0.24, 0.24], [0, 0.36, 0.34], [0.26, 0.44, 0.4], [0.56, 0.38, 0.34], [0.86, 0.2, 0.18, 0, -0.04], [1.1, 0.02, 0.02, 0, -0.1]], 11, 2.2); de(x, 'dorado'); cincho(x, -0.12, 0.27, 0.09, 0.05, 11); }),
      ojo: t((x) => { x.bisel = 0; x.tinte(0xffd51f); aZ(x, 0, 0.2, 0.38, () => { oc(x, [[0.16, 0], [0.16, 0.05], [0.12, 0.07]], 10); }); x.tinte(0x140d22); aZ(x, 0, 0.2, 0.46, () => { oc(x, [[0.07, 0], [0.07, 0.02]], 8); }); }, 3),
      aleta: t((x) => { de(x, 'tinta'); x.bisel = 0.01; x.placa([[0, -0.2], [0.34, -0.3], [0.46, 0.0], [0.2, 0.28], [0, 0.3]], 0.05, 0.01); }),
      brazos: t((x) => { vuelta(7, (a, i) => { const s = Math.sin(a), c = Math.cos(a), l = 0.72 + (i % 3) * 0.14; de(x, 'tinta'); miembro(x, [[s * 0.18, 0, c * 0.18], [s * 0.36, -l * 0.3, c * 0.36], [s * 0.26, -l * 0.7, c * 0.26], [s * 0.4, -l, c * 0.4]], [0.075, 0.06, 0.045, 0.03], 6); de(x, i % 2 ? 'dorado' : 'diente'); en(x, mt(s * 0.4, -l - 0.05, c * 0.4), () => gema(x, 0.05, 0.13)); }); }),
    }),
    mueve(p, e, r) { const a = suave(e.aviso), m = MAL(e), H = 0.62 + 0.07 * Math.sin(r * 2.1 + e.id), late = 0.5 + 0.5 * Math.sin(r * 4 + e.id); p.manto.position.set(0, H, 0); p.manto.scale.set(1 + a * 0.34 - late * 0.05, 1 - a * 0.16 + late * 0.07, 1 + a * 0.34 - late * 0.05); p.manto.rotation.set(-a * 0.35 + m * 0.6, 0, 0.1 * Math.sin(r * 1.4) + m * 0.5 * Math.sin(r * 7)); p.ojo.scale.set(1, m ? 0.15 : 1 + a * 0.2, 1); p.brazos.position.set(0, H - 0.1, 0); p.brazos.scale.set(1 + a * 0.4 - late * 0.12, 1 - a * 0.3 + late * 0.12, 1 + a * 0.4 - late * 0.12); p.brazos.rotation.set(Math.min(0.6, rapidez(e) * 0.06), r * 0.3, 0); p.aleta.position.set(0.26, 0.66, 0); p.aletaS.position.set(-0.26, 0.66, 0); p.aleta.rotation.y = 0.5 * Math.sin(r * 5); p.aletaS.rotation.y = -0.5 * Math.sin(r * 5); },
  },
  semaforo: {
    cuelga: { roja: 'caja', ambar: 'caja', verde: 'caja', brazo: 'caja', brazoS: 'caja' }, pares: ['pata', 'brazo'],
    piel: { k: 34, rampas: { chapa: CHAPA, negro: NEGRO, fierro: FIERRO, hueco: HUECO }, mano: { caja: (q) => { if (q.m === 'chapa' && q.nz < -0.3 && mod((q.x + q.y) * 9, 2) === 0) q.m = 'negro'; } } },
    partes: () => { const lampara = (h: number) => (x: Parameters<Parameters<typeof t>[0]>[0]): void => { x.bisel = 0; x.tinte(h); aZ(x, 0, 0, 0, () => { oc(x, [[0.155, 0], [0.15, 0.05], [0.09, 0.09]], 10); }); }; return {
      caja: t((x) => { de(x, 'negro'); x.bisel = 0.06; x.recta(0, 0.62, 0, 0.6, 1.3, 0.42); de(x, 'chapa'); x.bisel = 0.03; for (const s of [-1, 1]) x.recta(s * 0.34, 0.62, 0, 0.07, 1.36, 0.46); x.recta(0, 1.3, 0, 0.75, 0.08, 0.5); x.recta(0, -0.06, 0, 0.75, 0.08, 0.5); de(x, 'fierro'); for (const y of [1.02, 0.62, 0.22]) en(x, mt(0, y + 0.13, 0.3, -0.5), () => { x.recta(0, 0, 0, 0.38, 0.03, 0.22); }); oc(x, [[0.07, 1.34], [0.07, 1.5], [0.13, 1.54], [0.02, 1.62]], 8); }),
      roja: t(lampara(0xff2440), 3), ambar: t(lampara(0xffb01c), 3), verde: t(lampara(0x38f070), 3),
      pata: t((x) => { de(x, 'fierro'); miembro(x, [[0, 0, 0], [0.06, -0.34, 0.06], [0.05, -0.68, -0.02]], [0.06, 0.05, 0.05], 6); de(x, 'negro'); x.bisel = 0.03; x.recta(0.05, -0.73, 0.06, 0.2, 0.1, 0.34); }),
      brazo: t((x) => { de(x, 'fierro'); miembro(x, [[0, 0, 0], [0.24, -0.08, 0.04], [0.42, 0.06, 0.1]], [0.05, 0.04, 0.035], 6); de(x, 'chapa'); x.bisel = 0.015; en(x, mt(0.52, 0.1, 0.12), () => x.placa([[-0.14, -0.1], [0.06, -0.1], [0.06, -0.2], [0.27, 0], [0.06, 0.2], [0.06, 0.1], [-0.14, 0.1]], 0.05, 0.012)); }),
    }; },
    mueve(p, e, r, paso) { const a = suave(e.aviso), m = MAL(e), k = anda(e, 3), w = paso * 0.8, H = 0.8 + Math.abs(Math.sin(w)) * 0.05 * k - m * 0.12; p.caja.position.set(0, H, 0); p.caja.rotation.set(-a * 0.2 + m * 0.35, 0, 0.07 * Math.sin(w) * k + m * 0.3 * Math.sin(r * 6)); const cual = m ? Math.floor(r * 10) % 3 : e.estado === 'prepara' ? (a > 0.5 ? 2 : 1) : 0; (['verde', 'ambar', 'roja'] as const).forEach((n, i) => { p[n].position.set(0, [0.22, 0.62, 1.02][i], 0.2); p[n].scale.setScalar(i === cual ? 1.08 + 0.12 * a : 0.34); });
      p.pata.position.set(0.17, H - 0.06, 0); p.pataS.position.set(-0.17, H - 0.06, 0); p.pata.rotation.x = Math.sin(w) * 0.6 * k; p.pataS.rotation.x = -Math.sin(w) * 0.6 * k; const c = e.estado === 'prepara' ? Math.sin(r * 14) * 0.9 : 0.14 * Math.sin(r * 2); p.brazo.position.set(0.36, 0.86, 0); p.brazoS.position.set(-0.36, 0.86, 0); p.brazo.rotation.z = c + a * 0.5; p.brazoS.rotation.z = c - a * 0.5; },
  },
  cerrojo: {
    cuelga: { arco: 'cuerpo', ojo: 'cuerpo' }, pares: ['pataA', 'pataB'],
    piel: { k: 34, rampas: { chapa: CHAPA, fierro: FIERRO, hueco: HUECO, cuero: CUERO, negro: NEGRO }, mano: { cuerpo: (q) => { if (q.m === 'chapa' && Math.abs(q.ny) < 0.5 && mod(q.y * 11, 4) === 0) q.l -= 0.2; } } },
    partes: () => ({
      cuerpo: t((x) => { de(x, 'chapa'); bloque(x, [[0, 0.44, 0.3], [0.08, 0.56, 0.38], [0.56, 0.58, 0.4], [0.7, 0.48, 0.32]], 8, 4.6); de(x, 'fierro'); espejo((s) => { oc(x, [[0.13, 0.66], [0.13, 0.76], [0.1, 0.78]], 8, s * 0.3, 0, 0); for (const y of [0.12, 0.56]) aZ(x, s * 0.42, y, 0.37, () => { oc(x, [[0.045, 0], [0.03, 0.03]], 6); }); }); de(x, 'negro'); aZ(x, 0, 0.36, 0.385, () => { oc(x, [[0.2, 0], [0.2, 0.03], [0.16, 0.045]], 10); }); }),
      ojo: t((x) => { x.bisel = 0; x.tinte(LUZ); aZ(x, 0, 0.41, 0.425, () => { oc(x, [[0.08, 0], [0.08, 0.02]], 8); }); x.recta(0, 0.3, 0.435, 0.065, 0.17, 0.02); }, 4),
      arco: t((x) => { de(x, 'fierro'); x.tubo([v3(0.3, 0, 0), v3(0.3, 0.36, 0), v3(0.21, 0.58, 0), v3(0, 0.67, 0), v3(-0.21, 0.58, 0), v3(-0.3, 0.36, 0), v3(-0.3, 0.12, 0)], [0.075, 0.075, 0.075, 0.075, 0.075, 0.075, 0.075], 7, { ...F, pasos: 1 }); }),
      pataA: t((x) => { de(x, 'fierro'); miembro(x, [[0, 0, 0], [0.18, 0.06, 0.12], [0.26, -0.24, 0.2]], [0.075, 0.06, 0.05], 6); de(x, 'negro'); x.bisel = 0.02; x.recta(0.27, -0.27, 0.24, 0.16, 0.08, 0.22); }), pataB: t((x) => { de(x, 'fierro'); miembro(x, [[0, 0, 0], [0.18, 0.06, -0.1], [0.26, -0.24, -0.16]], [0.075, 0.06, 0.05], 6); de(x, 'negro'); x.bisel = 0.02; x.recta(0.27, -0.27, -0.14, 0.16, 0.08, 0.22); }),
    }),
    mueve(p, e, r, paso) { const a = suave(e.aviso), m = MAL(e), k = anda(e, 5), w = paso * 1.2, va = e.estado === 'golpe' ? 1 : 0, H = 0.36 + Math.abs(Math.sin(w)) * 0.07 * k - a * 0.08; p.cuerpo.position.set(0, H, -a * 0.14 * (1 - va)); p.cuerpo.rotation.set(va * 0.5 - a * 0.25 * (1 - va) + m * 0.3, 0, 0.09 * Math.sin(w) * k + m * 0.3 * Math.sin(r * 7)); const abre = va ? Math.max(0, 1 - e.t * 5) : e.estado === 'prepara' ? a : m * 0.7; p.arco.position.set(0, 0.7 + abre * 0.2, 0); p.arco.rotation.set(abre * 0.9, abre * 0.5, 0); p.ojo.scale.set(1 + a * 0.2, m ? 0.2 : 1, 1);
      for (const [n, f] of [['pataA', 0], ['pataB', Math.PI]] as const) for (const s of [1, -1]) { const q = p[s > 0 ? n : `${n}S`], c = Math.sin(w + f + (s > 0 ? 0 : Math.PI)); q.position.set(s * 0.36, 0.33 + Math.max(0, c) * 0.1 * k, n === 'pataA' ? 0.14 : -0.14); q.rotation.y = s * c * 0.45 * k; } },
  },
  farsante: {
    cuelga: { cabeza: 'torso', brazo: 'torso', brazoS: 'torso', espada: 'brazo' }, pares: ['pierna', 'brazo'],
    piel: { k: 36, rampas: { diario: DIARIO, negro: NEGRO, dorado: DORADO, fierro: FIERRO, hueco: HUECO }, mano: { torso: (q) => { if (q.m !== 'diario') return; const f = mod(q.y * q.k, 4); if (Math.abs(q.y - 0.6) < 0.05 && Math.abs(q.nz) > 0.3) { q.m = 'negro'; q.l = 0.3; } else if (f === 0 && mod(q.x * 24, 7) > 0) q.l -= 0.34; }, cabeza: (q) => { if (q.m === 'diario' && mod((q.y + q.x) * q.k, 5) === 0) q.l -= 0.28; }, pierna: (q) => { if (q.m === 'diario' && mod(q.y * q.k, 4) === 0) q.l -= 0.3; } } },
    partes: () => ({
      torso: t((x) => { de(x, 'diario'); bloque(x, [[0, 0.2, 0.13], [0.24, 0.17, 0.12], [0.62, 0.32, 0.17], [0.74, 0.2, 0.12]], 6, 3.4); de(x, 'negro'); cincho(x, 0.02, 0.2, 0.07, 0.03, 8); x.bisel = 0.01; en(x, mt(0, 0.5, -0.17, 0.1), () => x.placa([[-0.24, 0.22], [-0.36, -0.62], [-0.12, -0.5], [0, -0.72], [0.14, -0.5], [0.34, -0.66], [0.24, 0.22]], 0.03, 0.006)); }),
      cabeza: t((x) => { de(x, 'diario'); bloque(x, [[0, 0.1, 0.1], [0.12, 0.17, 0.17], [0.34, 0.16, 0.16], [0.42, 0.09, 0.09]], 7, 2.4); x.bisel = 0.01; en(x, mt(0, 0.34, 0), () => { x.placa([[-0.38, 0], [0, 0.36], [0.38, 0], [0.26, -0.03], [-0.26, -0.03]], 0.2, 0.01); }); de(x, 'negro'); en(x, mt(0, 0.22, 0.165), () => x.recta(0, 0, 0, 0.32, 0.11, 0.05)); }),
      ojos: t((x) => { x.bisel = 0; x.tinte(LUZ); espejo((s) => en(x, mt(s * 0.075, 0, 0, 0, 0, s * 0.35), () => { x.recta(0, 0, 0, 0.09, 0.035, 0.03); })); }, 4),
      brazo: t((x) => { de(x, 'diario'); miembro(x, [[0, 0, 0], [0.12, -0.24, 0.05], [0.1, -0.44, 0.22]], [0.08, 0.06, 0.05], 6); de(x, 'negro'); en(x, mt(0.1, -0.46, 0.26), () => gema(x, 0.08, 0.08)); }),
      espada: t((x) => { de(x, 'dorado'); oc(x, [[0.03, -0.12], [0.03, 0.05], [0.15, 0.08], [0.13, 0.13], [0.02, 0.15]], 8); }), hoja: t((x) => { de(x, 'fierro'); x.tubo([v3(0, 0.12, 0), v3(0, 1.25, 0)], [0.028, 0.004], 5, { ...F, pasos: 1 }); }, 2),
      pierna: t((x) => { de(x, 'diario'); miembro(x, [[0, 0, 0], [0.05, -0.36, 0.07], [0.04, -0.74, -0.03]], [0.1, 0.075, 0.055], 6); de(x, 'negro'); x.bisel = 0.03; x.recta(0.04, -0.78, 0.05, 0.13, 0.1, 0.28); }),
    }),
    mueve(p, e, r, paso) { const a = suave(e.aviso), m = MAL(e), k = anda(e, 6), w = paso, va = e.estado === 'golpe' ? 1 : 0, miente = e.amaga ? 1 : 0, H = 0.86 + Math.abs(Math.sin(w)) * 0.06 * k - va * 0.14; p.torso.position.set(0, H, 0); p.torso.rotation.set(0.12 * k + va * 0.45 - a * 0.22 + m * 0.4, -0.5 * a + va * 0.4, 0.04 * Math.sin(r * 2) + m * 0.3 * Math.sin(r * 6)); p.cabeza.position.set(0, 0.76, 0); p.cabeza.rotation.set(m * 0.4, 0.25 * Math.sin(r * 1.7), miente * 0.35 * Math.sin(r * 22)); p.torso.updateMatrix(); p.ojos.position.set(0, 0.98, 0.2).applyMatrix4(p.torso.matrix); p.ojos.rotation.copy(p.torso.rotation);
      p.brazo.position.set(0.3, 0.66, 0); p.brazo.rotation.set(-0.5 - a * 1.7 + va * 0.6, 0, 0.15 + a * 0.4); p.brazoS.position.set(-0.3, 0.66, 0); p.brazoS.rotation.set(0.5 * Math.sin(w) * k + a * 0.6, 0, -0.5 - a * 0.6); p.espada.position.set(0.1, -0.46, 0.28); p.espada.rotation.set(1.35 - a * 0.5, 0, 0); p.brazo.updateMatrix(); p.espada.updateMatrix(); p.hoja.position.set(0, 0, 0); p.hoja.quaternion.identity(); p.hoja.matrix.copy(p.torso.matrix).multiply(p.brazo.matrix).multiply(p.espada.matrix); p.hoja.matrix.decompose(p.hoja.position, p.hoja.quaternion, p.hoja.scale);
      p.pierna.position.set(0.13, H, 0); p.piernaS.position.set(-0.13, H, 0); p.pierna.rotation.x = Math.sin(w) * 0.75 * k - va * 0.7 - a * 0.2; p.piernaS.rotation.x = -Math.sin(w) * 0.75 * k + va * 0.6 + a * 0.3; },
  },
};
