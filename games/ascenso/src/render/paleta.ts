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
  fragua: { piedra: 0x6a6280, piso: 0x5f5876, ambiente: 0x84779a, rebote: 0xb0805f, cenit: 0xc79a5e, horizonte: 0x2c2338, niebla: 0x43324a, fuerza: 1.34 },
  viento: { piedra: 0x5b6890, piso: 0x586284, ambiente: 0x9095ab, rebote: 0x6c6a78, cenit: 0xe2cf96, horizonte: 0x46527a, niebla: 0x5d6a92, fuerza: 1.12 },
  temple: { piedra: 0x4f6e80, piso: 0x476474, ambiente: 0x86a4aa, rebote: 0x5f9488, cenit: 0xdccf97, horizonte: 0x1f4560, niebla: 0x4a7484, fuerza: 1.16 },
  filo: { piedra: 0x514868, piso: 0x4b4365, ambiente: 0x776a96, rebote: 0x86607a, cenit: 0xf0a860, horizonte: 0x4d2f55, niebla: 0x6a4358, fuerza: 1.2 },
} as const;
