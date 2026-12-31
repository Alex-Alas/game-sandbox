// Qué pieza atraviesa a cuál: cada cuentero con cada sombrero y cada espalda, contra brazos y lo que flota a su alrededor. Lo usa tests/ropa.test.mjs.
// A mano: node games/standofflimits/tools/roces.mjs
import { personaje, cuerpos } from '../src/libro/cuenteros.js';
import { ROPERO } from '../src/ropa.js';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { lee } from '../src/libro/modelos.js';
{ const b = gunzipSync(readFileSync(new URL('../../../public/standofflimits/cuenteros/cuenteros.dat', import.meta.url))); lee(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }
/** ¿Se cruzan dos listas de triángulos? Aristas de una contra caras de la otra. Devuelve cuántas aristas cruzan y un punto. */
export function cruza(A, B) {
  const caja = (P) => { const m = [9, 9, 9], M = [-9, -9, -9]; for (let i = 0; i < P.length; i++) { m[i % 3] = Math.min(m[i % 3], P[i]); M[i % 3] = Math.max(M[i % 3], P[i]); } return [m, M]; }, [a0, a1] = caja(A), [b0, b1] = caja(B), lo = a0.map((v, i) => Math.max(v, b0[i])), hi = a1.map((v, i) => Math.min(v, b1[i])); if (lo.some((v, i) => v > hi[i])) return { n: 0 };
  const cerca = (P) => { const r = []; for (let i = 0; i < P.length; i += 9) { let ok = true; for (let k = 0; k < 3 && ok; k++) if (Math.max(P[i + k], P[i + 3 + k], P[i + 6 + k]) < lo[k] || Math.min(P[i + k], P[i + 3 + k], P[i + 6 + k]) > hi[k]) ok = false; if (ok) r.push(i); } return r; }, ta = cerca(A), tb = cerca(B); let n = 0, en = null;
  const unos = (P, l, Q, m) => { for (const i of l) for (let e = 0; e < 3; e++) { const a = i + e * 3, b = i + (e + 1) % 3 * 3, x = P[a], y = P[a + 1], z = P[a + 2], dx = P[b] - x, dy = P[b + 1] - y, dz = P[b + 2] - z; for (const t of m) { const ux = Q[t + 3] - Q[t], uy = Q[t + 4] - Q[t + 1], uz = Q[t + 5] - Q[t + 2], vx = Q[t + 6] - Q[t], vy = Q[t + 7] - Q[t + 1], vz = Q[t + 8] - Q[t + 2], px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-9) continue; const sx = x - Q[t], sy = y - Q[t + 1], sz = z - Q[t + 2], u = (sx * px + sy * py + sz * pz) / det; if (u < 0 || u > 1) continue; const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (dx * qx + dy * qy + dz * qz) / det; if (v < 0 || u + v > 1) continue; const w = (vx * qx + vy * qy + vz * qz) / det; if (w >= 0 && w <= 1) { n++; en ??= [x + dx * w, y + dy * w, z + dz * w].map(c => +c.toFixed(2)); } } } };
  unos(A, ta, B, tb); unos(B, tb, A, ta); return { n, en };
}
const puntos = (g, m) => { const r = []; m.updateWorldMatrix(true, true); m.traverse(k => { const p = k.geometry?.attributes.position; if (!p) return; const e = k.matrixWorld.elements, a = p.array; for (let i = 0; i < a.length; i += 3) r.push(e[0] * a[i] + e[4] * a[i + 1] + e[8] * a[i + 2] + e[12], e[1] * a[i] + e[5] * a[i + 1] + e[9] * a[i + 2] + e[13], e[2] * a[i] + e[6] * a[i + 1] + e[10] * a[i + 2] + e[14]); }); return r; };
/** Los roces de un atuendo: brazo a tres alturas y lo flotante en varios instantes. */
export function roces(id, ropa) {
  const g = personaje(id, ropa, { partes: true }), t = g.tramos, r = [], ve = (n, A, m, B) => { if (!A || !B) return; const c = cruza(A, B); if (c.n > 2) r.push(`${id} ${JSON.stringify(ropa)}: ${n} × ${m} (${c.n}) en ${c.en}`); };
  ve('mano izquierda', t.izq, 'sombrero', t.sombrero); ve('espalda', t.espalda, 'sombrero', t.sombrero); if (g.brazo) for (const x of [Math.max(-0.6, g.tope), 0, 0.5]) { g.anima(0); g.brazo.rotation.x = x; const b = puntos(g, g.brazo); ve(`brazo ${x}`, b, 'sombrero', t.sombrero); ve(`brazo ${x}`, b, 'mano izquierda', t.izq); ve(`brazo ${x}`, b, 'espalda', t.espalda); }
  const l = [['orbita', g.sueltos.orbita], ['brazo mágico', g.sueltos.brazos], ['fuego', g.sueltos.fuego], ['llama', g.sueltos.llama && [g.sueltos.llama]]]; for (const [n, ms] of l) if (ms) for (const s of [0.4, 2.1, 4.3, 7.7]) { g.anima(s); if (g.brazo) g.brazo.rotation.x = 0; for (const m of ms) { const p = puntos(g, m); for (const k of ['sombrero', 'izq', 'espalda']) ve(n, p, k, t[k]); if (g.brazo) ve(n, p, 'brazo', puntos(g, g.brazo)); } } return [...new Map(r.map(x => [x.replace(/\(.*/, ''), x])).values()];
}
export function todos() { const r = []; for (const id of cuerpos) { if (id === 'nadie') { r.push(...roces(id, {})); continue; } for (const s of ROPERO.sombrero.de) r.push(...roces(id, { sombrero: s.id })); for (const e of ROPERO.espalda.de.slice(1)) for (const s of ['propio', 'charro', 'hongo']) r.push(...roces(id, { espalda: e.id, sombrero: s })); } return r; }
if (import.meta.url === `file://${process.argv[1]}`) { const r = todos(); console.log(r.join('\n')); console.log(r.length, 'roces'); }
