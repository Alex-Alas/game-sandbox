// Los estilos de la fábrica. Son datos: el motor es el mismo y cambiar de uno a otro no recarga nada.
// Colores en 0..1 tal como se ven (sin conversión sRGB). Las luces pueden pasar de 1. El porqué de cada uno está en ESTILO.md.
const BASE = {
  alto: 420,            // píxeles de alto de la imagen interna
  persp: 0,             // 0 = isométrica; si no, campo de visión en grados
  vista: 10.4,          // metros de alto que entran en pantalla
  snap: 0,              // temblor de vértices estilo PS1
  trama: 0,             // 0 = Bayer, 1 = puntos de imprenta
  facetas: 0,           // 1 = cada cara plana, sin suavizar
  lustre: 0,            // brillo de plástico, como los render de los 90
  bandas: 5, detalle: 1, grosor: 1, halo: .7, tinta: [.018, .016, .045],
  cie: 'degradado',     // degradado | noche | dia | vortice | papel
  luna: [0, 0, 0, 0], nebulosa: [0, 0, 0],
  niebla: [0, 0, 0, 0], // color y densidad por distancia
  bruma: [0, 0],        // niebla por altura: desde qué y para abajo, y en cuántos metros se cierra
  rayos: .5, brillo: .5, sat: 1.1, contraste: 1.08, expo: 1, vineta: .75, niveles: 0, grano: 0,
  oleo: 0, pez: 0, crt: 0, // pincelada, ojo de pez, tubo de TV
  duo: null,            // [sombra, medio, luz, fuerza]: lleva todo a tres tonos; lo rojo y naranja se salva
  paleta: [],           // hasta 16 colores: nada se pinta fuera de ellos
};
const ESTILOS = {
  maqueta: {
    nombre: 'Maqueta gótica', lema: 'Sala recortada en lo negro, luz de ventana y velas', escena: 'sala',
    suelo: [.19, .14, .28], cielo: [.36, .36, .62], sol: [.62, 1.55, 1.32], vela: [2.4, 1.15, .40],
    rayos: .85, brillo: .75, sat: 1.12, niebla: [.05, .05, .12, 0], fondo: [[.035, .032, .070], [.085, .075, .15]],
  },
  tinta: {
    nombre: 'Tinta callejera', lema: 'Contorno negro gordo, dos tonos y puntos de imprenta', escena: 'sala',
    alto: 560, vista: 10, trama: 1, bandas: 2, detalle: .35, grosor: 2, halo: 1, tinta: [.015, .02, .03],
    suelo: [.20, .30, .36], cielo: [.42, .60, .64], sol: [1.05, 1.2, 1.0], vela: [1.5, .28, .22],
    rayos: .25, brillo: .25, sat: 1.05, contraste: 1.12, fondo: [[.03, .05, .07], [.16, .32, .35]],
  },
  ps1: {
    nombre: 'Pesadilla PS1', lema: 'Píxel gordo, vértices que tiemblan, tramado y niebla', escena: 'sala',
    alto: 240, persp: 58, vista: 8.2, snap: 1, bandas: 9, detalle: .9, grosor: 0, halo: 0, tinta: [0, 0, 0],
    suelo: [.12, .10, .13], cielo: [.26, .20, .40], sol: [1.0, .55, 1.6], vela: [1.5, 1.35, .35],
    rayos: .55, brillo: .45, sat: 1.15, contraste: 1.05, niebla: [.125, .06, .24, .055], fondo: [[.125, .06, .24], [.30, .09, .38]], niveles: 22, grano: .03,
  },
  roja: {
    nombre: 'Catedral roja', lema: 'Dos colores: sangre y sombra. Todo se lee a contraluz', escena: 'claustro',
    alto: 480, bandas: 4, detalle: .55, grosor: 1, halo: .85, tinta: [.03, .0, .015],
    suelo: [.10, .045, .13], cielo: [.20, .11, .27], sol: [2.2, .30, .20], vela: [1.9, .60, .30],
    rayos: .42, brillo: .7, sat: 1.05, contraste: 1.2, vineta: 1.1, niebla: [.26, .02, .05, .012], fondo: [[.05, .004, .014], [.52, .04, .05]],
    duo: [[.012, .0, .022], [.52, .05, .10], [1.05, .70, .50], .32],
  },
  medianoche: {
    nombre: 'Medianoche 98', lema: 'Render de caja de juego viejo: cielo violeta, piedra húmeda y plástico', escena: 'castillo',
    alto: 480, lustre: .9, bandas: 24, detalle: .8, grosor: 0, halo: 0,
    suelo: [.10, .11, .30], cielo: [.26, .34, .92], sol: [.78, .92, 1.5], vela: [2.0, 1.2, .35],
    rayos: 0, brillo: .7, sat: 1.32, contraste: 1.2, vineta: .55, niebla: [.16, .06, .42, .012],
    cie: 'noche', fondo: [[.40, .10, .62], [.035, .02, .16]], nebulosa: [.50, .10, .72], luna: [.42, .80, .085, 1], niveles: 30, grano: .015,
  },
  damero: {
    nombre: 'Damero onírico', lema: 'Pisos de ajedrez, esferas imposibles y un tubo de TV mirando', escena: 'damero',
    alto: 400, lustre: 1.3, bandas: 16, detalle: .3, grosor: 0, halo: 0,
    suelo: [.20, .16, .46], cielo: [.50, .46, 1.0], sol: [1.05, .88, 1.15], vela: [1.5, .4, 1.6],
    rayos: 0, brillo: .8, sat: 1.3, contraste: 1.14, vineta: .7, niebla: [.26, .10, .60, .010],
    cie: 'vortice', fondo: [[.09, .03, .30], [.42, .14, .85]], nebulosa: [.95, .25, .85], luna: [-.10, .72, 0, 1], crt: .55, niveles: 26,
  },
  cuento: {
    nombre: 'Cuento pintado', lema: 'Telón al óleo: siluetas oscuras delante, niebla verde detrás', escena: 'claustro',
    alto: 560, oleo: 1, bandas: 10, detalle: .8, grosor: 1, halo: .5, tinta: [.01, .035, .06],
    suelo: [.07, .17, .22], cielo: [.24, .50, .54], sol: [1.0, 1.75, 1.35], vela: [2.4, 1.2, .35],
    rayos: 1.0, brillo: .65, sat: 1.12, contraste: 1.06, vineta: 1.0, niebla: [.30, .56, .50, .030], fondo: [[.20, .42, .40], [.62, .85, .70]],
  },
  crepusculo: {
    nombre: 'Píxel al ocaso', lema: 'Quince colores lavanda, ni uno más, y bruma en capas', escena: 'mirador',
    alto: 300, bandas: 4, detalle: 1, grosor: 1, halo: 0, tinta: [.12, .11, .20],
    suelo: [.36, .33, .50], cielo: [.62, .57, .78], sol: [.86, .62, .70], vela: [1.8, 1.0, .5],
    rayos: 0, brillo: .3, sat: .9, contraste: 1.02, vineta: .25, niebla: [.60, .57, .80, .028], bruma: [-1.6, 6.5], fondo: [[.52, .53, .76], [.93, .78, .84]],
    paleta: [0x1b1a2c, 0x2b2a42, 0x3d3a5a, 0x514c73, 0x6a648f, 0x8580ab, 0xa29ec6, 0xbdb3d6, 0xe0c4d6, 0x33443f, 0x4c6353, 0x6f8a66, 0xa3b07c, 0xb5698a, 0xf0c27a, 0xf6ecdf],
  },
  verde: {
    nombre: 'Verde enfermo', lema: 'Cocina de madrugada vista por una mirilla, luz de tele y foco', escena: 'cocina',
    alto: 300, persp: 74, vista: 6.4, snap: 1, bandas: 8, detalle: 1, grosor: 0, halo: 0, pez: .55,
    suelo: [.10, .13, .05], cielo: [.25, .31, .13], sol: [.30, .42, .18], vela: [2.1, 1.7, .55],
    rayos: 0, brillo: .6, sat: 1.0, contraste: 1.16, vineta: 1.15, fondo: [[.01, .015, .005], [.03, .045, .015]], niveles: 18, grano: .075,
    duo: [[.012, .02, .006], [.30, .37, .09], [.92, 1.0, .58], .62],
  },
  sol: {
    nombre: 'Barrio a pleno sol', lema: 'Dos tonos secos, sombras turquesa y cielo de vacaciones', escena: 'calle',
    alto: 600, bandas: 2, detalle: .45, grosor: 2, halo: 0, tinta: [.09, .07, .13],
    suelo: [.44, .47, .60], cielo: [.54, .66, .80], sol: [1.12, .98, .72], vela: [.5, .4, .2],
    rayos: 0, brillo: .12, sat: 1.18, contraste: 1.02, vineta: .1, niebla: [.70, .88, 1.0, .006], cie: 'dia', fondo: [[.66, .88, .98], [.16, .52, .92]],
  },
  taller: {
    nombre: 'Taller de facetas', lema: 'Pocas caras, todas a la vista, sobre fondo de estudio', escena: 'taller',
    alto: 640, facetas: 1, bandas: 14, detalle: .25, grosor: 0, halo: 0,
    suelo: [.26, .24, .30], cielo: [.62, .62, .66], sol: [.95, .86, .74], vela: [.9, .42, .30],
    rayos: 0, brillo: .25, sat: 1.12, contraste: 1.1, vineta: .9, niebla: [.20, .20, .215, .022], fondo: [[.20, .20, .215], [.26, .26, .28]],
  },
};
export const VARIANTES = Object.fromEntries(Object.entries(ESTILOS).map(([k, v]) => [k, { ...BASE, ...v }]));
