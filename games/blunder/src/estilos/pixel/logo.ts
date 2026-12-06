// El logo BLUNDER! en pixel art, dibujado en tiempo de carga con Canvas 2D a partir de una tipografía de 5×7 hecha a mano (sin
// archivos): letras gordas (cada celda = 2×2 px), relleno en tres tonos (luz arriba, sombra abajo), contorno de tinta y sombra
// dura. Se muestra con `image-rendering: pixelated` a un factor entero de píxeles de pantalla. Devuelve la imagen como data URL.
const GLIFOS: Record<string, string[]> = {
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  N: ['10001', '11001', '10101', '10101', '10011', '10001', '10001'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  '!': ['001', '001', '001', '001', '001', '000', '001'],
};
const ESC = 2, MARGEN = 2, SOMBRA = 2, SEP = 1;

export const LOGO_TEXTO = 'BLUNDER!';
// Tamaño de la imagen en píxeles del logo (para el CSS)
export function logoTam(): { w: number, h: number } {
  let w = 0;
  for (const c of LOGO_TEXTO) w += GLIFOS[c][0].length * ESC + SEP * ESC;
  w -= SEP * ESC;
  return { w: w + MARGEN * 2 + SOMBRA, h: 7 * ESC + MARGEN * 2 + SOMBRA };
}

// rojo: todas las letras en rojo (la pantalla de muerte); si no, marfil y el «!» rojo como en el título original
export function logoUrl(rojo = false): string {
  const { w, h } = logoTam();
  const cv = document.createElement('canvas');
  cv.width = w, cv.height = h;
  const x = cv.getContext('2d')!;
  // Máscara de celdas llenas
  const celdas: { px: number, py: number, signo: boolean }[] = [];
  let cx = MARGEN;
  for (const c of LOGO_TEXTO) {
    const gl = GLIFOS[c];
    for (let j = 0; j < 7; j++) for (let i = 0; i < gl[j].length; i++) if (gl[j][i] === '1') for (let a = 0; a < ESC; a++) for (let b = 0; b < ESC; b++) celdas.push({ px: cx + i * ESC + a, py: MARGEN + j * ESC + b, signo: c === '!' });
    cx += (gl[0].length + SEP) * ESC;
  }
  const llena = new Set(celdas.map(c => c.px + ',' + c.py));
  // Sombra dura (abajo a la derecha) y contorno de tinta (vecindad de 8)
  x.fillStyle = '#07060f';
  for (const c of celdas) x.fillRect(c.px + SOMBRA, c.py + SOMBRA, 1, 1);
  x.fillStyle = '#0a0813';
  for (const c of celdas) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!llena.has(c.px + dx + ',' + (c.py + dy))) x.fillRect(c.px + dx, c.py + dy, 1, 1);
  // Relleno: luz arriba, sombra abajo (cada letra en 3 bandas)
  const MARFIL = ['#e0dae6', '#cdc6d8', '#a49cbf', '#776e9c'], ROJO = ['#ff7a70', '#ff3b30', '#b02a30', '#6a1d2c'];
  for (const c of celdas) {
    const j = c.py - MARGEN, banda = j < 3 ? 0 : j < 7 ? 1 : j < 11 ? 2 : 3;
    x.fillStyle = (rojo || c.signo ? ROJO : MARFIL)[banda];
    x.fillRect(c.px, c.py, 1, 1);
  }
  return cv.toDataURL('image/png');
}
