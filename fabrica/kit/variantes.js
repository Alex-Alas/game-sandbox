// Las tres variantes de la fábrica. Son datos: el motor es el mismo y cambiar de una a otra no recarga nada.
// Colores en 0..1 tal como se ven (sin conversión sRGB). Las luces pueden pasar de 1.
export const VARIANTES = {
  maqueta: {
    nombre: 'Maqueta gótica', lema: 'Sala recortada en lo negro, luz de ventana y velas',
    alto: 420,            // píxeles de alto de la imagen interna
    persp: 0,             // 0 = isométrica; si no, campo de visión en grados
    vista: 10.4,          // metros de alto que entran en pantalla
    snap: 0,              // temblor de vértices estilo PS1 (rejilla en píxeles)
    trama: 0,             // 0 = Bayer, 1 = puntos de imprenta
    bandas: 5, detalle: 1, grosor: 1, halo: .7, tinta: [.018, .016, .045],
    suelo: [.19, .14, .28], cielo: [.36, .36, .62],
    sol: [.62, 1.55, 1.32], rayos: .85, vela: [2.4, 1.15, .40],
    niebla: [.05, .05, .12, 0], fondo: [[.035, .032, .070], [.085, .075, .15]],
    brillo: .75, sat: 1.12, contraste: 1.08, niveles: 0, grano: 0,
  },
  tinta: {
    nombre: 'Tinta callejera', lema: 'Contorno negro gordo, dos tonos y puntos de imprenta',
    alto: 560, persp: 0, vista: 10, snap: 0, trama: 1,
    bandas: 2, detalle: .35, grosor: 2, halo: 1, tinta: [.015, .02, .03],
    suelo: [.20, .30, .36], cielo: [.42, .60, .64],
    sol: [1.05, 1.2, 1.0], rayos: .25, vela: [1.5, .28, .22],
    niebla: [.2, .4, .42, 0], fondo: [[.03, .05, .07], [.16, .32, .35]],
    brillo: .25, sat: 1.05, contraste: 1.12, niveles: 0, grano: 0,
  },
  ps1: {
    nombre: 'Pesadilla PS1', lema: 'Píxel gordo, vértices que tiemblan, tramado y niebla',
    alto: 240, persp: 58, vista: 8.2, snap: 1, trama: 0,
    bandas: 9, detalle: .9, grosor: 0, halo: 0, tinta: [0, 0, 0],
    suelo: [.12, .10, .13], cielo: [.26, .20, .40],
    sol: [1.0, .55, 1.6], rayos: .55, vela: [1.5, 1.35, .35],
    niebla: [.125, .06, .24, .055], fondo: [[.125, .06, .24], [.30, .09, .38]],
    brillo: .45, sat: 1.15, contraste: 1.05, niveles: 22, grano: .03,
  },
};
