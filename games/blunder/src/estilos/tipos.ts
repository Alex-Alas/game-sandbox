// Un ESTILO es todo lo que cambia el aspecto de BLUNDER! sin tocar la sim ni el HUD de DOM: materiales, la sala (piso,
// paredes, props), luces, post-proceso y un CSS para el HUD y el título. render.ts le pide cosas a `ST` (el estilo
// activo) en puntos fijos; lo que un estilo no define queda como en la prueba en gris.
// El del juego es el Templo pixel; ?estilo=gris vuelve a la prueba en gris. Los estilos viven en src/estilos/<id>.ts.
import type * as THREE from 'three';
import type { View } from '../render.ts';
import type { State, Kind } from '../sim/state.ts';

// Qué es lo que se está vistiendo (para que un estilo pinte distinto a las piezas, al héroe, a los muros o al piso)
export type Rol = 'pieza' | 'heroe' | 'muro' | 'piso' | 'prop' | 'oro';
// Lo mínimo que render.ts le toca a un material de cuerpo: el color base y el brillo de aviso (BLANCO/ROJO/ROTO).
// MeshStandard/Toon/Lambert/Phong sirven tal cual; un ShaderMaterial propio tiene que ofrecer estos tres campos.
export type MatEm = THREE.Material & { color: THREE.Color, emissive: THREE.Color, emissiveIntensity: number };
export type ModeloId = Kind | 'alfil' | 'caballo';

export interface Estilo {
  id: string;
  nombre: string;
  pitch: string;                     // una línea: de qué va
  antialias?: boolean;               // opción del WebGLRenderer (se fija al crearlo); por defecto true
  fondo?: number;                    // color de lo que rodea a la maqueta (por defecto casi negro)
  // Material de un cuerpo
  mat?(color: number, rol: Rol): MatEm;
  // Reemplaza el armado de la sala (piso, losa, paredes, pilares, antorchas, props). Todo va colgado de v.root.
  // Devuelve lo que se anima cada cuadro (llamas, polvo, etc.)
  sala?(v: View): { update?(t: number, dt: number): void } | void;
  // Reemplaza las luces por defecto (v.scene, v.sun). Las antorchas de la sala se ponen acá.
  luces?(v: View): void;
  // Detalles que se le suman a cada modelo ya armado (ojos, brasas, contorno…). `g` ya tiene los cuerpos; `body` son
  // los materiales que se encienden con los avisos
  modelo?(v: View, id: ModeloId, g: THREE.Group, body: MatEm[]): void;
  // Ajustes finales del renderer, la cámara, etc. (una vez, al terminar de armar todo)
  listo?(v: View): void;
  // Cada cuadro, después de que sync() puso la cámara y las piezas
  cuadro?(v: View, s: State, dt: number): void;
  // Dibuja el cuadro. Si no está, renderer.render(scene, cam). Acá va el post-proceso (render a baja, contorno, paleta…)
  dibujar?(v: View): void;
  // Cambió el tamaño de la pantalla (w × h en px CSS)
  tamano?(v: View, w: number, h: number): void;
  // CSS extra para el HUD, el título y las pantallas (el <body> lleva data-estilo="<id>")
  css?: string;
}
