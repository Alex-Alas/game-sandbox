// Estilo «pixel» — «Templo pixel» (DD-04: 3D pixelado con el pipeline de GRISÚ, versión mínima). Un templo de azul-violeta casi negro con
// luz cálida focal: la escena se dibuja a baja resolución (alto ~315 px, factor entero), contorno de 1 px, rampas toon de 4 tonos, paleta
// cuantizada en OKLab con tramado Bayer y ampliación a vecino más cercano. Los avisos del piso son entradas exactas de la paleta y llevan
// un borde de tinta de 1 px: se leen sobre cualquier tono de piso. Archivos: pixel/{paleta,materiales,tubo,sala,modelos,logo,css}.ts.
import * as THREE from 'three';
import type { Estilo } from './tipos.ts';
import type { View } from '../render.ts';
import { FONDO } from './pixel/paleta.ts';
import { matCuerpo } from './pixel/materiales.ts';
import { luces, sala, E } from './pixel/sala.ts';
import { modelo } from './pixel/modelos.ts';
import { Tubo } from './pixel/tubo.ts';
import { CSS } from './pixel/css.ts';
import { logoUrl, logoTam } from './pixel/logo.ts';

let tubo: Tubo | null = null;

export const PIXEL: Estilo = {
  id: 'pixel',
  nombre: 'TEMPLO PIXEL',
  pitch: 'Un templo de azul-violeta casi negro con luz cálida focal, dibujado a 315 px de alto y ampliado sin una media tinta: contorno de 1 px, paleta cerrada y tramado.',
  antialias: false,
  fondo: parseInt(FONDO.slice(1), 16),
  mat: matCuerpo,
  luces,
  sala,
  modelo,
  css: CSS,
  listo(v: View) {
    v.scene.background = null;                 // el fondo lo pone el tubo (un Color forzaba un clear que borraba la profundidad del 2.º pase)
    tubo = new Tubo(v.renderer);
    // El logo (imagen generada por Canvas 2D) y su tamaño entero de píxeles
    try {
      const t = logoTam(), st = document.createElement('style');
      st.id = 'pixel-logo';
      st.textContent = `body[data-estilo="pixel"] { --logo: url(${logoUrl(false)}); --logo-rojo: url(${logoUrl(true)}); --lw: ${t.w}; --lh: ${t.h}; }`;
      document.head.append(st);
    } catch (e) { console.warn('[pixel] logo', e); }
  },
  cuadro(v: View) {
    // La linterna del héroe lo acompaña (su charco de luz cálida)
    if (E.heroe) E.heroe.position.set(v.hero.position.x, 3.3, v.hero.position.z);
  },
  tamano(v: View, w: number, h: number) { tubo?.tamano(v, w, h); },
  dibujar(v: View) {
    if (!tubo) return;
    // Los calcos del piso (MeshBasic transparentes) van en la capa 3: el tubo los dibuja aparte, con la profundidad de la escena y SIN
    // mezcla, en orden de opacidad (gana el más fuerte: un aviso encima de un anillo no da un tercer color). La vitrina de
    // telegrafía (escena 11) tiene sus propios calcos
    for (const m of v.tele ? [...v.decals.items, ...v.tele.dec.items] : v.decals.items) {
      if (m.layers.mask !== 8) m.layers.set(3), m.material.blending = THREE.NoBlending;
      m.renderOrder = 2 + m.material.opacity;
    }
    // El aire (las partículas de fx3d y los fantasmas del héroe) va en la capa 4: el tubo lo compone encima de todo, tramado
    if (v.fx.aire.layers.mask !== 16) v.fx.aire.layers.set(4);
    for (const g of v.ghosts) if (g.layers.mask !== 16) g.layers.set(4);
    tubo.dibujar(v);
  },
};
export default PIXEL;
