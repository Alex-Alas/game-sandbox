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
  fragua: { piedra: 0xa8664c, piso: 0x7a6488, ambiente: 0x9a94a4, rebote: 0xa87a58, cenit: 0xffa64a, horizonte: 0x4a1f4a, niebla: 0x5a3444, fuerza: 1.2 },
  viento: { piedra: 0x5a86c8, piso: 0x6a9a96, ambiente: 0x98a2b4, rebote: 0x7c7a8e, cenit: 0x7cc4f0, horizonte: 0x2c4c94, niebla: 0x44648e, fuerza: 1.12 },
  temple: { piedra: 0x3f9a88, piso: 0x4c8e94, ambiente: 0x8eaaa8, rebote: 0x5a9a8c, cenit: 0xc8e69a, horizonte: 0x0f4a58, niebla: 0x2a7478, fuerza: 1.12 },
  filo: { piedra: 0x8a4a94, piso: 0x74507e, ambiente: 0x968a9e, rebote: 0x985a80, cenit: 0xff8a5c, horizonte: 0x5a1c62, niebla: 0x5a3258, fuerza: 1.15 },
} as const;
