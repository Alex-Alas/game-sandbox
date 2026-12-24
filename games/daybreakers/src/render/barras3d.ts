// Las barras de las que uno se cuelga, vestidas de algo que el castillo ya tenía: cada región usa la suya, por dentro y por fuera.
// Lo que las une es el agarre: cuero con el cordón cruzado entre dos anillos de latón. Donde hay eso, hay de dónde colgarse.
import type { BufferGeometry } from 'three';
import type { Barra } from '../sim/barras.ts';
import type { Region } from '../sim/obra.ts';
import { largo, mas, resta, v3, type V3 } from '../sim/vec.ts';
import { BR, HI, MARFIL, eslabones } from './forja.ts';
import { Talla } from './talla.ts';

const Y = v3(0, 1), ROBLE = 0xa8683a, HIERRO = 0x6a6e8c, SOGA = 0xc9a468, CUERO = 0xb06a34, PENDON = 0x2f4fb8, COBRE = 0xc8683a, ACERO = 0xb8c4d8;
type Amarre = { a: V3; b: V3 };

export function tallarBarra(b: Barra, de: Amarre[], region: Region): { cuerpo: BufferGeometry; /** La llama del farol. */ luz?: BufferGeometry } {
  let luz: Talla | null = null;
  const t = new Talla(), m = b.largo / 2, u = b.u, n = b.n, en = (s: number, f = 0, y = 0): V3 => mas(mas(mas(b.p, u, s), n, f), Y, y); t.extra = [0, 1, 8];
  /** Tramo de caña entre dos puntos a lo largo del eje. */
  const vara = (s0: number, s1: number, r0: number, r1 = r0, k = 9): Talla => t.tubo([en(s0), en(s1)], [r0, r1], k, { arriba: Y, pasos: 1, cantos: true }), anillo = (s: number, r: number, w: number, c = BR): Talla => { t.tinte(c, 0.8); return vara(s - w / 2, s + w / 2, r); };
  const barra = (a: V3, c: V3, r: number, k = 8): Talla => t.tubo([a, c], [r, r], k, { pasos: 1, cantos: true }), placa = (p: V3, x: V3, y: V3, z: V3, a: number, h: number, g: number): Talla => t.caja(p, [x, y, z], v3(a, h, g));
  const cuelgue = (f: (q: Amarre, lado: number) => void): void => de.forEach((q, i) => f(q, i ? 1 : -1)), techo = (q: Amarre): void => { t.tinte(HIERRO, 0.8); placa(mas(q.b, Y, -0.07), v3(1), Y, v3(0, 0, 1), 0.28, 0.09, 0.28); };
  // de qué es el cuerpo
  if (!b.fuera) {
    if (region === 'fragua') { // la percha del herrero: hierro negro, y en las puntas las herramientas que cuelgan
      t.tinte(HIERRO, 0.9); vara(-m, m, 0.045); cuelgue((q) => { t.tinte(HIERRO, 0.6); eslabones(t, mas(q.a, Y, 0.05), q.b, 0.13, 0.03, 8, 5); anillo((q.a.x - b.p.x) * u.x + (q.a.z - b.p.z) * u.z, 0.08, 0.12); techo(q); });
      for (const [s, k] of [[-m - 0.12, 0], [m + 0.12, 1]] as const) { const S = Math.sign(s); t.tinte(HIERRO, 0.9); vara(S * m, s + S * 0.14, 0.045, 0.03); t.tinte(HI, 1.1);
        if (k) { for (const f of [-1, 1]) t.tubo([en(s, f * 0.05, -0.02), en(s, f * 0.1, -0.5), en(s, f * -0.03, -0.72), en(s, f * 0.13, -0.95), en(s, f * 0.02, -1.15)], [0.026, 0.026, 0.032, 0.03, 0.02], 6, { pasos: 3 }); t.tinte(BR, 0.8); t.remache(en(s, 0.05, -0.7), n, 0.045); } // tenazas
        else { barra(en(s, 0, -0.03), en(s, 0, -0.85), 0.024, 6); t.tinte(COBRE); t.tubo([en(s, 0, -0.85), en(s, 0, -0.95), en(s, 0, -1.12), en(s, 0, -1.2)], [0.17, 0.18, 0.13, 0.03], 10, { pasos: 1, cantos: true }); } } // cucharón de colar
    } else if (region === 'viento') { // una verga de barco, colgada de cabos y con sus motones
      t.tinte(ROBLE, 0.9); vara(-m, 0, 0.042, 0.052); vara(0, m, 0.052, 0.042);
      for (const S of [-1, 1]) { const c = S * (m + 0.02); t.tinte(HIERRO, 0.9); vara(S * (m - 0.02), S * (m + 0.14), 0.062); t.rosca(en(S * (m + 0.1), 0, -0.09), u, Y, 0.045, 0.014, 9, 5); t.tinte(ROBLE, 0.7).caja(en(S * (m + 0.1), 0, -0.29), [u, Y, n], v3(0.07, 0.16, 0.1)); t.tinte(BR, 0.8); t.tubo([en(S * (m + 0.1) - 0.085, 0, -0.29), en(S * (m + 0.1) + 0.085, 0, -0.29)], [0.05, 0.05], 9, { arriba: Y, pasos: 1, cantos: true }); if (S > 0) { t.tinte(SOGA, 0.9); barra(en(c + 0.08, 0.08, -0.29), en(c + 0.08, 0.08, -1.15), 0.02, 6); barra(en(c + 0.08, 0.08, -1.1), en(c + 0.08, 0.08, -1.24), 0.045, 6); } } // motones en los penoles, y un cabo suelto
      cuelgue((q) => { t.tinte(SOGA, 0.9); const l = largo(resta(q.b, q.a)), k = Math.max(2, Math.round(l / 1.6)), P = Array.from({ length: k + 1 }, (_, i) => mas(q.a, Y, (i / k) * l)); t.tubo(P, P.map(() => 0.036), 6, { pasos: 1 }); for (const y of [0.1, 0.18, 0.26]) barra(mas(q.a, Y, y - 0.03), mas(q.a, Y, y + 0.03), 0.06, 7); techo(q); });
    } else if (region === 'temple') { // cañería: baja del techo, dobla y sigue; con bridas y su llave de paso
      t.tinte(COBRE); vara(-m, m, 0.048, 0.048, 10); cuelgue((q, S) => { const l = largo(resta(q.b, q.a)); t.tinte(COBRE).tubo([mas(q.a, u, -S * 0.12), mas(q.a, u, 0), mas(mas(q.a, u, S * 0.09), Y, 0.04), mas(mas(q.a, u, S * 0.12), Y, 0.14), mas(mas(q.a, u, S * 0.12), Y, 0.26)], [0.055, 0.075, 0.082, 0.078, 0.075], 10, { pasos: 2 }); barra(mas(mas(q.a, u, S * 0.12), Y, 0.25), mas(mas(q.a, u, S * 0.12), Y, l), 0.075, 10); t.tinte(BR, 0.75); for (let y = 0.45; y < l; y += 3.4) barra(mas(mas(q.a, u, S * 0.12), Y, y), mas(mas(q.a, u, S * 0.12), Y, y + 0.1), 0.13, 10); techo({ a: q.a, b: mas(q.b, u, S * 0.12) }); });
      { const c = en(m, 0, 1.15), p = 0.24; t.tinte(BR, 0.8); barra(c, mas(c, n, 0.3), 0.035); t.tinte(0xd8432f, 0.95).rosca(mas(c, n, 0.3), u, Y, p, 0.032, 14, 6); for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2, o = mas(c, n, 0.3); barra(o, mas(mas(o, u, Math.sin(a) * p), Y, Math.cos(a) * p), 0.02, 5); } }
    } else { // una alabarda de gala, colgada como trofeo
      t.tinte(ROBLE, 0.7); vara(-m, m, 0.045); cuelgue((q) => { t.tinte(HIERRO, 0.7); eslabones(t, mas(q.a, Y, 0.05), q.b, 0.12, 0.028, 8, 5); anillo((q.a.x - b.p.x) * u.x + (q.a.z - b.p.z) * u.z, 0.075, 0.1); techo(q); });
      const hoja = (ps: [number, number][], g: number): void => { const N = ps.length, c = ps.reduce((a, p) => [a[0] + p[0] / N, a[1] + p[1] / N], [0, 0]); for (let i = 0; i < N; i++) { const p = ps[i], q = ps[(i + 1) % N]; t.tri(en(p[0], 0, p[1]), en(q[0], 0, q[1]), en(c[0], g, c[1])); t.tri(en(q[0], 0, q[1]), en(p[0], 0, p[1]), en(c[0], -g, c[1])); } };
      t.tinte(ACERO, 1.1); hoja([[m + 0.02, 0.06], [m + 0.2, 0.09], [m + 0.8, 0], [m + 0.2, -0.09], [m + 0.02, -0.06]], 0.05); hoja([[m + 0.04, -0.05], [m + 0.24, -0.05], [m + 0.42, -0.48], [m + 0.14, -0.62], [m - 0.14, -0.48]], 0.045); hoja([[m + 0.06, 0.05], [m + 0.2, 0.05], [m + 0.16, 0.42]], 0.035); anillo(m, 0.075, 0.14); t.tinte(BR, 0.8); vara(-m - 0.02, -m - 0.2, 0.07, 0.02);
      t.tinte(0x8466b4, 1.1); for (const f of [-0.05, 0, 0.05]) t.tubo([en(-m + 0.04, f, -0.03), en(-m + 0.05, f * 1.6, -0.3), en(-m + 0.05, f * 2.4, -0.55)], [0.022, 0.04, 0.012], 5, { pasos: 2 }); // borla
    }
  } else if (de.length) {
    const [q, p] = de, muro = (): void => { t.tinte(HIERRO, 0.95); placa(mas(q.a, u, 0.06), n, Y, u, 0.28, 0.34, 0.1); t.tinte(BR, 0.8); for (const [x, y] of [[-0.2, 0.25], [0.2, 0.25], [-0.2, -0.25], [0.2, -0.25]]) t.remache(mas(mas(mas(q.a, u, 0.16), n, x), Y, y), u, 0.045); }, puntal = (c: number, r: number): void => { t.tinte(HIERRO, 0.95); placa(mas(p.b, u, 0.06), n, Y, u, 0.2, 0.24, 0.1); t.tinte(c, 0.95); const k = resta(p.b, p.a), g = mas(mas(p.a, k, 0.55), Y, -0.16); t.tubo([p.a, mas(mas(p.a, k, 0.25), Y, -0.12), g, p.b], [r, r, r, r], 7, { pasos: 3 }); };
    if (region === 'fragua') { // brazo de farol
      t.tinte(HIERRO, 0.95); vara(-m, m, 0.05); muro(); puntal(HIERRO, 0.045); t.rosca(en(m + 0.1, 0, 0.1), u, Y, 0.12, 0.03, 12, 5); const c = (y: number): V3 => en(m - 0.02, 0, y); t.tinte(HIERRO, 0.8); eslabones(t, c(-0.04), c(-0.36), 0.06, 0.016, 7, 4); t.tubo([c(-0.36), c(-0.42), c(-0.52)], [0.03, 0.1, 0.2], 6, { pasos: 1, suave: false, cantos: true }); t.tubo([c(-0.92), c(-0.98)], [0.19, 0.12], 6, { pasos: 1, suave: false, cantos: true }); for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2, x = Math.sin(a) * 0.17, z = Math.cos(a) * 0.17; barra(en(m - 0.02 + x, z, -0.52), en(m - 0.02 + x, z, -0.92), 0.016, 5); } luz = new Talla(); luz.extra = [0, 1, 3]; luz.tubo([c(-0.56), c(-0.72), c(-0.9)], [0.08, 0.13, 0.1], 6, { pasos: 1 });
    } else if (region === 'viento') { // asta de bandera
      t.tinte(ROBLE, 0.95); vara(-m, m, 0.056, 0.042); muro(); puntal(ROBLE, 0.05); t.tinte(BR, 0.85); vara(m, m + 0.1, 0.05, 0.09); vara(m + 0.1, m + 0.26, 0.09, 0.01); t.tinte(PENDON, 1.2); const A = [en(m - 0.36, 0, -0.03), en(m - 0.02, 0, -0.03), en(m + 0.06, 0.1, -0.62), en(m - 0.17, 0.05, -0.92), en(m - 0.42, 0.08, -0.6)]; for (const [i, j, k] of [[0, 1, 2], [0, 2, 4], [4, 2, 3]]) { t.tri(A[i], A[j], A[k]); t.tri(A[k], A[j], A[i]); } t.tinte(SOGA, 0.9); for (const s of [m - 0.34, m - 0.04]) vara(s - 0.02, s + 0.02, 0.062);
    } else if (region === 'temple') { // desagüe: el caño sale de una brida y termina en codo, goteando óxido
      t.tinte(COBRE); vara(-m, m - 0.1, 0.048, 0.048, 10); t.tubo([en(m - 0.14), en(m), en(m + 0.1, 0, -0.08), en(m + 0.12, 0, -0.26)], [0.06, 0.085, 0.09, 0.11], 10, { pasos: 2 }); t.tinte(BR, 0.75); for (const s of [-m + 0.3, m - 0.16]) vara(s - 0.05, s + 0.05, 0.13, 0.13, 10); muro(); puntal(HIERRO, 0.045);
    } else { // una lanza que alguien clavó en la piedra desde afuera
      t.tinte(ROBLE, 0.7); vara(-m, m, 0.05, 0.042); t.tinte(ACERO, 1.05); vara(-m + 0.05, -m + 0.5, 0.14, 0.055, 4); anillo(-m + 0.52, 0.075, 0.12); t.tinte(HIERRO, 0.6); for (const [f, y] of [[0.24, 0.12], [-0.2, 0.2], [0.05, -0.27], [-0.26, -0.1], [0.12, 0.3]]) t.tri(mas(q.a, u, 0.03), mas(mas(mas(q.a, u, 0.02), n, f), Y, y), mas(mas(mas(q.a, u, 0.02), n, f * 0.8 + 0.05), Y, y * 0.8)); puntal(ROBLE, 0.045); t.tinte(BR, 0.8); vara(m, m + 0.16, 0.065, 0.02); t.tinte(0x9c3a6a, 1.1); for (const f of [-0.06, 0, 0.06]) t.tubo([en(m - 0.06, f, -0.03), en(m - 0.05, f * 2, -0.34), en(m - 0.1, f * 2.6, -0.66)], [0.024, 0.045, 0.01], 5, { pasos: 2 });
    }
  }
  // el agarre: lo mismo en todas
  const g0 = b.s0 - 0.2, g1 = b.s1 + 0.2, k = Math.round((g1 - g0) * 26); t.tinte(CUERO); vara(g0, g1, 0.058, 0.058, 10);
  for (const f of [0, Math.PI]) { t.tinte(MARFIL, 1.1).tubo(Array.from({ length: k + 1 }, (_, i) => { const a = f + (i / 10) * Math.PI * (f ? -1 : 1); return en(g0 + (i / k) * (g1 - g0), Math.sin(a) * 0.06, Math.cos(a) * 0.06); }), Array.from({ length: k + 1 }, () => 0.0085), 4, { pasos: 1, suave: false }); } // el cordón, cruzado como en una empuñadura
  for (const g of [g0, g1]) anillo(g, 0.085, 0.09);
  return { cuerpo: t.geometria(), luz: (luz as Talla | null)?.geometria() };
}
