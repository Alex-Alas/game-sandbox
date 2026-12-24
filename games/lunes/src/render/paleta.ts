// La paleta entera: nadie más escribe un color a mano. Colores de caja de crayones, sombras a violeta y luces a amarillo.
import { Color } from 'three';
export const P = {
  tinta: 0x1d1030, arcilla: 0x6a4a9a, noche: 0x2a1650, paja: 0xffd64a, hierro: 0x1d1030, canto: 0xfff6dc, hilo: 0xfffbe8, texto: 0xfff6dc, ambiente: 0xc8b8e8,
  solInicio: 0xfff2cc, solCima: 0xffc45a, solBajo: 0xff5a3c, indigo: 0x4a35a8, azul: 0x2f6df0, purpura: 0x8a3fc4, bronce: 0xff9d2e, gris: 0xa89cc4,
  correr: 0x2f6df0, correrF: 0xbfe0ff, gancho: 0xffffff, impulso: 0xe04fd0, impulsoF: 0xffb8f0, encierro: 0xf0334a, encierroF: 0xff9aa5, salida: 0x2fc46a, salidaF: 0xb0ffb8,
  riel: 0xffe04f, agua: 0x2fb8d8, cobre: 0x5ff0d0, vapor: 0xffffff, tiempo: 0xffcf2e, peligro: 0xff5a1f, peligroF: 0xfff1dc, aviso: 0xffee3c, vida: 0x5fe07a,
} as const;
export const col = (h: number): Color => new Color(h);
export const css = (h: number): string => `#${h.toString(16).padStart(6, '0')}`;
/** Un color dueño por región, en cielo y niebla: cocina mostaza, tráfico celeste, baños turquesa, oficina fucsia. */
export const AIRE = {
  fragua: { piedra: 0xffe3a3, piso: 0xee5144, ambiente: 0xffe6c8, rebote: 0xd06a7a, alma: 0xff8a1f, cenit: 0xffd84a, horizonte: 0xff9a3c, niebla: 0xffa23a, fuerza: 1 },
  viento: { piedra: 0x6cc8ff, piso: 0x4fbf4a, ambiente: 0xe4f0ff, rebote: 0x7a8ad8, alma: 0x8ff0ff, cenit: 0x3a9bf5, horizonte: 0x8fdcff, niebla: 0x7accff, fuerza: 1 },
  temple: { piedra: 0x72dccd, piso: 0xf4fbff, ambiente: 0xdcfff6, rebote: 0x5a90d0, alma: 0x4dffb0, cenit: 0x8ff2d8, horizonte: 0x2fbec0, niebla: 0x35c4c0, fuerza: 1 },
  filo: { piedra: 0x975cd8, piso: 0xc73383, ambiente: 0xf0dcff, rebote: 0xa04ab0, alma: 0xffd24a, cenit: 0xff8ac0, horizonte: 0xb040b8, niebla: 0xb84ac0, fuerza: 1 },
} as const;
