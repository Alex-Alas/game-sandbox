// Donde se pelea con un jefe: una sola sala altísima, con tres pisos alrededor de un pozo abierto. Cada piso es la arena de esa región;
// entre uno y otro hay cornisas pegadas al muro y una compuerta que se abre cuando el jefe se escapa para arriba. Qué pasa en ella está en asalto.ts.
import { Obra } from './obra.ts';
import { v3 } from './vec.ts';

/** Metros de un piso al siguiente, y cuántos hay. */ export const ALTO = 44, PISOS = 3;
type P3 = [number, number, number];
/** Las cornisas que llevan de un piso al otro: arrancan en la terraza del fondo, dan la vuelta por el costado y salen por la compuerta del frente. */
const SUBE: P3[] = [[33, 14.1, 57], [33, 16.1, 52], [33, 18.1, 47], [33, 20, 38], [33, 22.1, 28], [32, 24.2, 20], [30, 26.3, 11.5], [23, 28.4, 6.5], [15.4, 30.5, 6.5], [7.8, 32.6, 6.5], [0.2, 34.7, 6.5], [-7.4, 36.8, 6.5], [-15, 38.9, 6.5], [-22.6, 41, 6.5], [-30, 43, 8.5]];
/** La compuerta: centro y medidas, vista desde arriba. */ export const BOCA = { x: -24.5, z: 8, w: 25, l: 14 };
/** Dónde se pisa al llegar arriba. */ export const LLEGADA: P3 = [-29, 0, 19];

/** Corre todo lo dibujado `y` metros para arriba y lo suma a `o`. `piso`: a cuál pertenece. */
function apilar(o: Obra, s: Obra, y: number, piso: number): void {
  const U = (p: { y: number }): void => { p.y += y; }, a = s.d, b = o.d;
  for (const q of a.solidos) { U(q.c); q.casco?.forEach(U); b.solidos.push(q); }
  for (const q of a.peligros) { if ('caja' in q) { U(q.caja.min); U(q.caja.max); if (q.t === 'agua') q.baja += y; } else U(q.c); b.peligros.push(q); }
  for (const l of ['puestos', 'adornos', 'discos', 'barras'] as const) for (const q of a[l]) { U(q.p); if (l === 'puestos') (q as { piso?: number }).piso = piso; (b[l] as unknown[]).push(q); }
  a.anclas.forEach(U); b.anclas.push(...a.anclas); for (const r of a.rieles) { r.ps.forEach(U); b.rieles.push(r); }
}
/** Lo que tiene cada piso alrededor del pozo. En el de abajo el anillo es macizo; en los otros es una losa y se ve para abajo. */
function piso(k: number, centro: (o: Obra, k: number) => void, pileta: boolean): Obra {
  const o = new Obra('piso', 'sala'), g = k ? 2 : 8;
  if (!k) o.caja(0, -8, 8, 74, 8, 14, 'piso').caja(0, -8, 36, 42, 1.4, 42); else o.caja(12.5, -g, 8, 49, g, 14, 'piso');
  o.caja(0, -g, 66, 74, g, 18, 'piso').caja(-29, -g, 36, 16, g, 42, 'piso').caja(29, -g, 36, 16, g, 42, 'piso');
  if (k && pileta) { o.caja(0, -8, 36, 42, 1.4, 42); for (const s of [-1, 1]) o.caja(s * 21.5, -8, 36, 1, 6, 44).caja(0, -8, 36 + s * 21.5, 42, 6, 1); }
  if (k) for (const s of [-1, 1]) o.caja(s * 21.2, -2.5, 36, 0.4, 0.5, 42.8, 'viga').caja(0, -2.5, 36 + s * 21.2, 42, 0.5, 0.4, 'viga');
  for (const s of [-1, 1]) {
    o.rampa(s * 32, 0, 18, s * 32, 6, 32, 8).losa(s * 32, 6, 38, 9, 13).rampa(s * 32, 6, 44, s * 32, 12, 58, 8).losa(s * 28, 12, 66, 17, 16).losa(s * 33, 20, 38, 7, 12, 0.8).viento(s * 25.2, 0.4, 38, 4.4, 23, 7, 14).correr(s * 36.75, 7, 20, 18, 7);
    o.losa(s * 20, 7, 38, 5, 6, 0.8).prisma(s * 16, 0, 59, 4, 4, 3, 3, 10).puesto('suelo', [s * 25.5, 0, 24], [s * 10, 0, 59], [s * 32, 6, 38], [s * 26, 12, 66], [s * 6, 12, 68]).puesto('percha', [s * 33, 20, 38], [s * 24, 12, 62], [s * 20, 7, 38]).puesto('aire', [s * 16, 17, 48], [s * 12, 18, 24]);
  }
  o.puesto('suelo', [14, 0, 9], ...(k ? [] : [[-14, 0, 9] as P3])); o.losa(0, 12, 69, 42, 12).ancla([0, 32, 22], [0, 32, 52], [22, 30, 38], [-22, 30, 38]).disco('tiempo', [0, 14, 66]).disco(k % 2 ? 'vida' : 'tiempo', [33, 21.4, 38]).disco('vida', [-33, 21.4, 38]);
  o.anillo('cadena', [[0, 1.3, 17.5], [8.6, 2.2, 19.5], [12.6, 5.6, 28], [12.8, 6.4, 38], [12.6, 5.9, 48], [8.6, 2.4, 56.5], [0, 1.3, 58.5], [-8.6, 2.4, 56.5], [-12.6, 5.9, 48], [-12.8, 6.4, 38], [-12.6, 5.6, 28], [-8.6, 2.2, 19.5]]);
  centro(o, k); return o;
}
function torre(id: string, l: boolean, centro: (o: Obra, k: number) => void, pileta = false): Obra {
  const o = new Obra(id, 'sala'), cima = ALTO * (PISOS - 1), y = cima + 12; o.d.pisos = PISOS;
  o.cascaron(76, -8, cima + 40, 76, [{ lado: 's', c: 0, y: 0 }, l ? { lado: 'o', c: 66, y } : { lado: 'n', c: 0, y }, ...[0, 1, 2].flatMap((k) => (['e', 'o'] as const).map((lado) => ({ lado, c: 36, y: 19 + k * ALTO, w: 24, h: 12 })))], 'reja', false);
  if (l) o.salida(-38, y, 66, 3); else o.salida(0, y, 76);
  const ruta: P3[] = [[0, 0, 3], [-22, 0, 9]];
  for (let k = 0; k < PISOS; k++) {
    const b = k * ALTO; apilar(o, piso(k, centro, pileta), b, k); if (k) o.d.peligros.push({ t: 'compuerta', piso: k, c: v3(BOCA.x, b - 0.6, BOCA.z), h: v3(BOCA.w / 2, 0.4, BOCA.l / 2) });
    ruta.push(...(k ? [[-24.5, b, 17.5] as P3] : []), [-32, b, 16.4], [-32, b + 6, 34], [-32, b + 6, 43], [-32, b + 12, 59]);
    if (k === PISOS - 1) { ruta.push(...((l ? [[-37, b + 12, 66]] : [[-24, b + 12, 68], [0, b + 12, 70], [0, b + 12, 75]]) as P3[])); continue; }
    ruta.push([-24, b + 12, 68], [0, b + 12, 70], [26, b + 12, 67]); for (const [i, [x, h, z]] of SUBE.entries()) { ruta.push([x, b + h, z]); if (i === 3) continue; const ancho = i < 3 ? [7, 3.8] : i < 7 ? [6, 5.6] : [5.4, 7]; o.losa(x, b + h, z, ancho[0], ancho[1], 0.7); if (i > 4) o.adorno('cadena', x, b + h, z, 0, Math.min(18, (i > 11 ? 14 : ALTO - 2 - h)), 0); }
    const P = o.d.puestos; for (const i of [4, 6, 8, 10, 13]) P.push({ k: 'percha', p: v3(SUBE[i][0], b + SUBE[i][1], SUBE[i][2]), piso: k + 0.5 }); for (const [x, h, z] of [[20, 24, 30], [10, 32, 18], [-4, 38, 20], [-14, 41, 26], [24, 34, 16]]) P.push({ k: 'aire', p: v3(x, b + h, z), piso: k + 0.5 });
    o.disco('tiempo', [32, b + 25.6, 20], [0.2, b + 36.1, 6.5]).disco('vida', [15.4, b + 31.9, 6.5]);
  }
  return o.cierra().ruta(...ruta);
}
const cuelga = (o: Obra, k: number, l: P3[]): void => { if (k) for (const [x, y, z] of l) o.adorno('cadena', x, y, z, 0, 30 - y, 0); };
/** El yunque en su lago de acero; arriba, el mismo yunque colgado de cadenas. */
export const torreFragua = (l = false): Obra => torre('arenaAltaFragua', l, (o, k) => {
  if (!k) { o.fundido(0, -2.6, 36, 42, 42).prisma(0, -6.6, 36, 10, 14, 8, 11, 6.6); for (const [x, z] of [[-14, 24], [14, 24], [-14, 48], [14, 48]]) o.prisma(x, -6.6, z, 5, 5, 4, 4, 8.6, 'muro'); }
  else { o.prisma(0, -5, 36, 2, 3, 8, 11, 5); for (const [x, z] of [[-14, 24], [14, 24], [-14, 48], [14, 48]]) o.prisma(x, -1.4, z, 2, 2, 5.4, 5.4, 3.4); cuelga(o, k, [[-14, 2, 24], [14, 2, 24], [-14, 2, 48], [14, 2, 48], [-8, 4, 26], [8, 4, 46]]); }
  o.prisma(0, 0, 36, 8, 11, 18, 24, 4).adorno('brasa', 0, 4.1, 36, 6, 0.4, 10).losa(0, 7.5, 53, 6, 6, 0.8).puesto('suelo', [-6, 4, 28], [6, 4, 44]); if (!k) o.prensa(0, 4.02, 36, 7, 7, 8, 4.2, 0, 3);
});
/** Discos flotantes sobre un ojo de viento que atraviesa los tres pisos. */
export const torreViento = (l = false): Obra => torre('arenaAltaViento', l, (o, k) => {
  if (!k) o.vacio(0, -5.4, 36, 42, 42).viento(0, -5, 36, 12, 24, 12, 13); o.losa(0, 6, 22, 8, 7, 0.9).losa(0, 9, 50, 8, 7, 0.9);
  for (const [x, y, z] of [[-13, 2, 28], [13, 2, 28], [-13, 4.6, 46], [13, 4.6, 46]]) { o.fragil(x, y, z, 7, 7); o.adorno('cadena', x, y, z, 0, 34 - y, 0); }
  if (k === PISOS - 1) o.prisma(0, 26, 36, 16, 16, 6, 6, 12); o.puesto('suelo', [0, 6, 22], [0, 9, 50]);
});
/** La cisterna de la campana; arriba, piletas que se llenan con la misma marea. */
export const torreTemple = (l = false): Obra => torre('arenaAltaTemple', l, (o, k) => {
  if (k) o.agua(0, -8, 36, 42, 42, -5.6, -0.5); else o.agua(0, -8, 38, 74, 74, -5.6, 0.75); o.losa(0, 7.5, 53, 7, 6, 0.8).losa(0, 7.5, 19, 7, 6, 0.8);
  for (const [x, z] of [[-14, 22], [14, 22], [-14, 50], [14, 50]]) o.flota(x, -5.5, z, 5.5, 5.5, k ? 5.2 : 6.4); for (const s of [-1, 1]) o.vapor(s * 17, -6.6, 36, 2, 24, 4.4, s > 0 ? 0 : 0.5, 19).puesto('agua', [s * 9, -6, 26], [s * 9, -6, 46]);
}, true);
/** La gran aguja y sus manecillas: el mismo eje sube por los tres pisos. */
export const torreFilo = (l = false): Obra => torre('arenaAltaFilo', l, (o, k) => {
  if (!k) o.vacio(0, -5.4, 36, 42, 42).prisma(0, -6.6, 36, 10, 10, 18, 18, 5.6); else o.prisma(0, -4.4, 36, 5, 5, 18, 18, 3.4); for (const a of [0, Math.PI / 4]) o.girada(0, 1, 36, 22, 4, 22, a, 0);
  o.prisma(0, 3, 36, 4, 4, 0.5, 0.5, 34, 'viga'); if (k !== 1) o.cuchilla(0, 4.3, 36, 'y', 17, 0.8); if (k) o.cuchilla(0, 10, 36, 'y', 17, -0.6);
  o.girada(-17, 6, 24, 1.2, 14, 9, 0.6, 0.3).girada(17, 6, 48, 1.2, 14, 9, 0.6, -0.3).puesto('suelo', [-7, 3, 36], [7, 3, 36]);
});
