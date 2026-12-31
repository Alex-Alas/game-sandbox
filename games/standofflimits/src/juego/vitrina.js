// Fotos de catálogo del ropero. Solo las usa tools/vinetas.mjs; el juego carga las imágenes ya hechas.
import { Obra, T } from '../libro/piezas.js';
import { personaje } from '../libro/cuenteros.js';
import { SOMBREROS, BOTAS, ARMAS, ROSTROS, ESPALDAS, rollo } from '../libro/ropero.js';
import { ROPERO, PARTES } from '../ropa.js';
export const lista = () => PARTES.flatMap(k => ROPERO[k].de.slice(k === 'soga' || k === 'arma' ? 0 : 1).map(p => [k, p.id]));
const solo = (f) => () => { const o = new Obra(); Obra.quieto = true; f(o); Obra.quieto = false; return o.malla(); }, W = { w: 260, h: 220, fino: 2, fov: 24 };
export function pieza(v, parte, id) {
  if (parte === 'sombrero') return v.foto(solo(SOMBREROS[id]), g => { g.rotation.set(0.16, 0.5, 0); }, { ...W, ojo: [0, 1.1, ['copa', 'maceta', 'gallina', 'tarta'].includes(id) ? 6.6 : 5.9], a: [0, ['copa', 'maceta', 'gallina', 'tarta', 'plumon'].includes(id) ? 0.62 : 0.4, 0] });
  if (parte === 'botas') return v.foto(solo(o => { for (const s of [-1, 1]) o.en({ x: s * 0.2, z: s * 0.06, ry: s * 0.1 }, o => BOTAS[id](o, s)); }), g => { g.rotation.y = 0.75; }, { ...W, ojo: [0, 0.75, 2.2], a: [0, 0.19, 0] });
  if (parte === 'arma') return v.foto(solo(ARMAS[id]), g => { g.rotation.y = 1.2; g.position.x = -0.27; }, { ...W, ojo: [0, 0.3, 2.15], a: [0, 0.03, 0] });
  if (parte === 'soga') return v.foto(solo(o => rollo(o, id)), g => { g.rotation.set(-0.25, 0.5, 0); }, { ...W, ojo: [0, 0.1, 1.7], a: [0, 0.02, 0] });
  if (parte === 'rostro') return v.foto(solo(o => { o.bola(0, 0, 0, 1, '#d9a878', { sy: 1.05, tela: 6 }); for (const s of [-1, 1]) o.bola(s * 0.4, 0.08, 0.92, 0.13, T.tinta, { sz: 0.4, sinTinta: true }); o.cil(0, -1.9, 0, 0.3, 1, '#a8702f', { tela: 6 }); ROSTROS[id](o); }), g => { g.rotation.y = 0.35; }, { ...W, ojo: [0, 0.2, 8.4], a: [0, -0.35, 0] });
  if (parte === 'espalda') return v.foto(solo(o => o.en({ ry: Math.PI }, ESPALDAS[id])), g => { g.rotation.y = 0.4; }, { ...W, ojo: [0, 0.3, { cuerda: 2.6, mochila: 3.4, guitarra: 3.9, caparazon: 3.4, ataud: 4.4 }[id] ?? 5], a: [0, { banderin: 0.3, cuerda: -0.1 }[id] ?? -0.25, 0] });
  return v.foto(() => personaje('chepito', { tinte: id }, { arma: false }), g => { g.rotation.y = 0.35; g.anima(0.6, 0); }, { ...W, ojo: [0, 1.5, 7], a: [0, 1.12, 0] });
}
