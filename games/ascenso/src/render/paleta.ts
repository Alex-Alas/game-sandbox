// La paleta entera: nadie más escribe un color a mano. Abajo de la línea, acero frío; arriba, paja; entre medio, el revenido.
import { Color } from 'three';
export const P = {
  arcilla: 0x454a6b, noche: 0x11121f, paja: 0xddc47c, hierro: 0x0a0c0b, canto: 0xc9d6c4, hilo: 0xfff3cf, texto: 0xede6d2, ambiente: 0x5c5f80,
  solInicio: 0xfff0ce, solCima: 0xffb765, solBajo: 0xf0683a, indigo: 0x39427e, azul: 0x2f4e86, purpura: 0x6e4672, bronce: 0xa8743a, gris: 0x7e8a8c,
  correr: 0x3561eb, correrF: 0xa9c4ff, gancho: 0xcde9f3, impulso: 0xb555ac, impulsoF: 0xf0c4ea, encierro: 0xd71f37, encierroF: 0xff9aa5, salida: 0x379f8d, salidaF: 0xa9f0e0,
  riel: 0xcde9f3, agua: 0x24587a, cobre: 0x6fc7a8, vapor: 0xeef3ea, tiempo: 0xf9d545, peligro: 0xf46d17, peligroF: 0xfff1dc, aviso: 0xfbfd8d, vida: 0x7fe0b0,
} as const;
export const col = (h: number): Color => new Color(h);
export const css = (h: number): string => `#${h.toString(16).padStart(6, '0')}`;
/** Carácter de cada región: tinte de la piedra, ambiente, cielo y niebla. */
export const AIRE = {
  fragua: { piedra: 0x6a6280, piso: 0x5f5876, ambiente: 0x685a86, rebote: 0x93603f, cenit: 0xb98348, horizonte: 0x1d1629, niebla: 0x33243f, fuerza: 1.2 },
  viento: { piedra: 0x5b6890, piso: 0x586284, ambiente: 0x737a94, rebote: 0x57566a, cenit: 0xcbb482, horizonte: 0x2f3754, niebla: 0x414a6b, fuerza: 1 },
  temple: { piedra: 0x4a6388, piso: 0x546478, ambiente: 0x6f8790, rebote: 0x4a7471, cenit: 0xb7b487, horizonte: 0x14313d, niebla: 0x2f4d56, fuerza: 1.02 },
  filo: { piedra: 0x514868, piso: 0x4b4365, ambiente: 0x62527f, rebote: 0x704863, cenit: 0xd98d4c, horizonte: 0x33193b, niebla: 0x4b2a44, fuerza: 1.06 },
} as const;
