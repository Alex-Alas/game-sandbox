// Arenas en caja gris. Cajas con centro (x, z), medio tamaño (w, d), base y tope (b, t). Dos bandos: A en −x, B en +x; todo es simétrico.
const caja = (x, z, w, d, t, b = 0) => ({ x, z, w, d, b, t }), piso = (x, z, w, d, t = 0) => caja(x, z, w, d, t, t - 1.2);
const par = (...cs) => cs.flatMap(c => (c.x || c.z) ? [c, { ...c, x: -c.x, z: -c.z }] : [c]); // simetría por giro de media vuelta
const muro = (x, z, w, d, h = 2.6) => ({ ...caja(x, z, w, d, h), muro: true });

// Dicen-Que: la plaza donde se entra al juego. Las casas y juguetes con función están en juego/pueblo.js; acá solo lo que estorba.
const casa = (x, z, w, d, h = 7) => ({ ...caja(x, z, w, d, h), muro: true });
const salto = (x, z, y, tx, tz, ty, T) => ({ x, z, y, r: 1.2, vx: (tx - x) / T, vy: (ty + 0.4 - y) / T + 10 * T, vz: (tz - z) / T, golT: T }); // parábola exacta: G = 20
const PUEBLO = {
  R: 99, vacio: true, fijo: true, sale: [[-3, 6], [3, 6], [-6, 9], [6, 9], [-22, 15], [-19, 17.5], [-16, 15], [-10, 17], [0, 0]],
  cancha: { x: 17, z: 14, w: 7.5, d: 5 }, mesa: { x: 0, z: -34, y: 6 },
  saltos: [salto(-9, -9.5, 0, 0, -33, 6, 2.1), salto(25.5, 2, 0, 37, 2, 3, 1.5), salto(-25.5, 4, 0, -37, 4, 3, 1.5), salto(0, -37.5, 6, 0, 7, 0, 2.6), salto(38, 4.8, 3, 21, 3, 0, 1.7), salto(-38, 6.8, 3, -21, 5, 0, 1.7)],
  cajas: [piso(0, 0, 28, 21), piso(0, -34, 5.5, 5, 6), piso(37, 2, 4.4, 4.4, 3), piso(-37, 4, 4.4, 4.4, 3),
    casa(0, -17.5, 6, 3, 10), casa(-13.5, -17.5, 3.6, 2.6, 6.5), casa(13.5, -17.5, 3.6, 2.6, 7), casa(-24.5, -9, 2.6, 3.8, 6), casa(24.5, -9, 2.6, 3.8, 6.5),
    caja(0, -3, 3.4, 3.4, 0.5), casa(0, -3, 0.9, 0.9, 3), casa(-21.5, 19, 3.4, 0.4, 1.1), casa(-25, 11, 1, 1, 1.4), casa(8.5, 4, 1.7, 0.8, 1.5), casa(-13, 6.5, 0.8, 0.8, 1.2), casa(-14.3, 7.1, 0.6, 0.6, 0.7), casa(12, -8, 0.7, 0.7, 0.8), casa(6.4, -12.3, 0.55, 0.55, 1.1)],
};
export const ARENAS = {
  pueblo: PUEBLO,
  duelo: { R: 15, cajas: [piso(0, 0, 16, 9), ...par(muro(5, 3, 1.6, 0.8), muro(8.5, -4, 0.8, 1.6), muro(1.6, -5.2, 1.4, 0.7)), muro(0, 0, 0.8, 1.8)], sale: [[-13, 2], [-13, -2]] },
  colina: { R: 14, cajas: [piso(0, 0, 14, 14), caja(0, 0, 7, 7, 1), caja(0, 0, 4.6, 4.6, 2), caja(0, 0, 2.8, 2.8, 3), ...par(muro(9.5, 6, 1.4, 0.7), muro(9.5, -6, 0.7, 1.4))], sale: [[-12, 3], [-12, -3]] },
  nubes: { R: 17, vacio: true, cajas: [piso(0, 0, 4, 4, 1), ...par(piso(11, 0, 4.5, 6)), ...par(piso(3.5, 9, 3.4, 2.6), piso(-3.5, 9, 3, 2.6)), ...par(piso(5.6, 0, 1.2, 1.1, 0.5)), ...par(muro(9, 3, 0.6, 1.4)), muro(0, 0, 0.6, 1.6, 3)], sale: [[-12, 3], [-12, -3]] },
  soga: { R: 15, cajas: [piso(0, 0, 16, 7), ...par(muro(6.5, 4.6, 1.5, 0.6), muro(6.5, -4.6, 1.5, 0.6)), ...par(muro(11, 0, 0.6, 1.4))], sale: [[-12, 3], [-12, -3]] },
  carreta: { R: 18, cajas: [piso(0, 0, 19, 9), ...par(muro(5, 4.6, 1.6, 0.8), muro(5, -4.8, 1.6, 0.8), muro(11, 5, 0.8, 1.4), muro(11, -5, 0.8, 1.4)), muro(0, 5.4, 1.4, 0.8), muro(0, -5.4, 1.4, 0.8)], sale: [[-16, 3], [-16, -3]] },
  bandera: { R: 17, cajas: [piso(0, 0, 18, 10), ...par(muro(10, 3.5, 0.7, 2), muro(10, -3.5, 0.7, 2), muro(4, 0, 0.7, 2.2), muro(4.5, 7, 2, 0.7)), muro(0, -4.4, 1.6, 0.6), muro(0, 4.4, 1.6, 0.6)], sale: [[-15, 3.5], [-15, -3.5]] },
  escondite: { R: 13, cajas: [piso(0, 0, 13, 10), ...par(muro(5, 4, 1.5, 0.6), muro(5, -5, 0.6, 1.5), muro(9.5, 0, 0.6, 2)), muro(0, 0, 2.4, 0.8)], sale: [[-11, 3], [-11, -3]] },
  robo: { R: 18, cajas: [piso(0, 0, 19, 5.5), ...par(muro(6, 2.6, 1.6, 0.6), muro(6, -2.8, 0.8, 0.6), muro(11, 0, 0.6, 1.6)), caja(0, 0, 2.6, 2, 0.5)], sale: [[-16, 2.5], [-16, -2.5]] },
  dinamita: { R: 12, cajas: [piso(0, 0, 12, 12), ...par(muro(5, 5, 1.2, 1.2), muro(5, -5, 1.2, 1.2)), muro(0, 0, 1.6, 1.6, 2)], sale: [[-9, 2.5], [-9, -2.5]] },
  sombrero: { R: 14, cajas: [piso(0, 0, 14, 11), ...par(muro(6, 4.5, 1.8, 0.7), muro(6.5, -5, 0.7, 1.8)), caja(0, 0, 3, 3, 0.8)], sale: [[-12, 3], [-12, -3]] },
  rodeo: { R: 16, cajas: [piso(0, 0, 17, 9)], sale: [[-9, 3], [-9, -3]] },
  mina: { R: 12, vacio: true, tablas: 2.4, cajas: [], sale: [[-6, 2.4], [-6, -2.4]] },
};
export const LOSAS = () => { const v = []; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if (Math.abs(i) + Math.abs(j) < 7) v.push({ ...piso(i * 2.4, j * 2.4, 1.2, 1.2), losa: true, cae: -1 }); return v; };
