// Estilo «pintado» — MAZMORRA PINTADA. Piedra gorda y biselada con texturas pintadas a mano (Canvas 2D), charcos de luz ámbar de las
// antorchas contra la piedra fría azul-gris, musgo, cajas de madera y un fondo azul marino. Referencia: refs/ref-2-mazmorra-pintada.jpg.
//   PIEDRA  azul-gris #566176 (piso, de bajo contraste) a #68748d (muros), musgo #5d7a37, madera #7a5233, fondo #0b1130.
//   LUZ     hemisférica fría #9db2ee + sol frío #cdd8ff (la ÚNICA sombra) + 3 antorchas ámbar #ffbf80 sin sombra, pegadas a las
//           paredes del fondo: los charcos mueren a ~3 m de la pared y el centro de la sala queda frío.
//   ACENTO  el héroe en crema #f2e6c4 con contorno de tinta y un brillo cálido propio; las piezas, en tierras y verdes apagados.
//   SEÑAL   la de siempre (render.ts); sin mapa de tonos ni bloom: BLANCO/ROJO/MORADO/DORADO/CELESTE/NARANJA/AZUL salen con su color.
// Costo: sin pasadas de post-proceso a resolución interna (una sola pasada de multiplicación a pantalla completa para la viñeta y
// el grano), 3 luces puntuales sin sombra (2 en el teléfono), la sala fundida en 6 mallas, la sombra solo del sol.
import * as THREE from 'three';
import { W, H } from '../sim/arena.ts';
import type { Estilo } from './tipos.ts';
import { crearMat } from './pintado/mat.ts';
import { salaPintada, ANTORCHAS, setLuces } from './pintado/sala.ts';
import { pintarModelo } from './pintado/modelos.ts';
import { crearPost, dibujarPost } from './pintado/post.ts';
import { esBarato } from './pintado/util.ts';
import { CSS_PINTADO } from './pintado/css.ts';

export const PINTADO: Estilo = {
  id: 'pintado',
  nombre: 'PINTADO',
  pitch: 'Mazmorra pintada: piedra gorda y biselada con textura de pincel, charcos de luz de antorcha contra la piedra fría, musgo y cajas de madera.',
  fondo: 0x0b1130,
  mat: crearMat,
  luces(v) {
    const barato = esBarato();
    // El sol frío: la única luz con sombra. Cae desde el oeste, así las sombras van hacia abajo a la derecha en la pantalla.
    v.sun.color.set('#dde2f0'), v.sun.intensity = 2.25;
    v.sun.position.set(W / 2 - 11, 18, H / 2 + 2), v.sun.target.position.set(W / 2, 0, H / 2);
    v.sun.shadow.mapSize.set(barato ? 512 : 1024, barato ? 512 : 1024), v.sun.shadow.bias = -0.0006, v.sun.shadow.normalBias = 0.03, v.sun.shadow.radius = 3;
    v.scene.add(new THREE.HemisphereLight('#bac4de', '#403a4e', 1.5));
    // Las antorchas: luz ámbar desaturada, sin sombra, de alcance corto (los charcos) y pegadas a las paredes de atrás
    const luces: THREE.PointLight[] = [];
    ANTORCHAS.forEach((t, i) => {
      if (barato && i === 2) return;
      const l = new THREE.PointLight('#ffb870', 40, 10, 2);
      l.position.set(t.lado === 'n' ? t.x : 0.6, 2.05, t.lado === 'n' ? 0.6 : t.z), l.userData.i0 = l.intensity;
      v.scene.add(l), luces.push(l);
    });
    setLuces(luces);
  },
  sala: v => salaPintada(v),
  modelo(_v, id, g, body) { pintarModelo(id, g, body); },
  listo(v) {
    v.renderer.toneMapping = THREE.NoToneMapping;
    crearPost(esBarato());
  },
  dibujar: dibujarPost,
  css: CSS_PINTADO,
};
export default PINTADO;
