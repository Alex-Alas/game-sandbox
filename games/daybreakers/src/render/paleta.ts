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
  fragua: { piedra: 0x8a5344, piso: 0x75503f, ambiente: 0xffc9a0, rebote: 0x6a3460, alma: 0xff8a1f, cenit: 0xf08c34, horizonte: 0xc04c24, niebla: 0xb5481f, fuerza: 1 },
  viento: { piedra: 0x5f7f96, piso: 0x4c7c36, ambiente: 0xbfe0ff, rebote: 0x3a5090, alma: 0x8ff0ff, cenit: 0x3fb0e0, horizonte: 0x1a86b4, niebla: 0x1a80ae, fuerza: 1 },
  temple: { piedra: 0x35807e, piso: 0x4f8c88, ambiente: 0xb8ffe8, rebote: 0x1f5a90, alma: 0x4dffb0, cenit: 0x2fc4a4, horizonte: 0x0f7a7c, niebla: 0x0f7474, fuerza: 1 },
  filo: { piedra: 0x594684, piso: 0x5e3a70, ambiente: 0xdcc4ff, rebote: 0x6a2a80, alma: 0xffd24a, cenit: 0xa860e0, horizonte: 0x6a34a8, niebla: 0x6432a0, fuerza: 1 },
} as const;
