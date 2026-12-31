// Los cuenteros modelados en Blender (arte/cuenteros.py) y sus caras ilustradas (arte/caras.py). Hay que cargarlos antes de llamar a `personaje`.
import * as THREE from 'three';
export const MODELOS = {}, CARAS = {};
/** Lee el paquete: cabecera en JSON y, detrás, las listas compactas de cada parte. */
export function lee(buf) {
  const n = new DataView(buf).getUint32(0, true), cab = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), b = 4 + n, L = (T, o, c) => new T(buf, b + o, c);
  for (const id in cab) { const m = MODELOS[id] = { paleta: cab[id].paleta, partes: {} }; for (const k in cab[id].partes) { const h = cab[id].partes[k]; m.partes[k] = { p: L(Int16Array, h.p, h.v * 3), n: L(Int8Array, h.n, h.v * 3), m: L(Uint8Array, h.m, h.v), a: L(Uint8Array, h.a, h.v), t: L(Uint16Array, h.t, h.i), u: h.u != null ? L(Float32Array, h.u, h.v * 2) : null }; } } return MODELOS;
}
let yendo = null;
export const carga = (base = '../../standofflimits/cuenteros/') => yendo ??= (async () => {
  const r = await fetch(`${base}cuenteros.dat`); if (!r.ok) throw new Error('no llegaron los cuenteros'); lee(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  await Promise.all(Object.keys(MODELOS).map(async (id) => { const t = CARAS[id] = await new THREE.TextureLoader().loadAsync(`${base}${id}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; }));
})();
const C = new THREE.Color();
/** Vuelca una parte en una Obra: color (teñido si toca), sombra de contacto y material. */
export function vierte(o, id, parte, q, quieto = false) {
  const m = MODELOS[id], s = m?.partes[parte]; if (!s) return o; const pal = m.paleta.map(([c, tela, tine]) => { C.set(tine ? q(c) : c); return [C.r, C.g, C.b, tela + (quieto ? 16 : 0)]; }), b = o.s;
  for (const i of s.t) { const k = i * 3, c = pal[s.m[i]], a = 0.42 + 0.58 * Math.min(1, s.a[i] / 215); b.p.push(s.p[k] / 8192, s.p[k + 1] / 8192, s.p[k + 2] / 8192); b.n.push(s.n[k] / 127, s.n[k + 1] / 127, s.n[k + 2] / 127); b.c.push(c[0] * a, c[1] * a, c[2] * a); b.v.push(0); b.t.push(1); b.m.push(c[3]); } return o;
}
export const uvDe = (id) => { const s = MODELOS[id].partes.cabeza, r = new Float32Array(s.t.length * 2); s.t.forEach((i, k) => { r[k * 2] = s.u[i * 2]; r[k * 2 + 1] = s.u[i * 2 + 1]; }); return r; };
