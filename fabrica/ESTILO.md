# Guía de estilo

## Lo que comparten las tres variantes

1. **Oscuro con un camino de luz.** Medido en 20 referencias: 16 tienen luminancia media por debajo del 30 %. Objetivo de una captura: media 14–25, mediana 10–20, percentil 95 entre 35 y 60.
2. **Dos familias de color vecinas y un acento.** En 14 de 20, dos tonos contiguos llevan el 70 % del color. El acento es de alguien: rojo de SARNA, amarillo ácido de La Mano. No se usa en el decorado salvo para señalar el camino.
3. **La luz cuenta.** Ventana, vela, portal. Cada charco de luz está por algo: marca al enemigo, la salida o un objeto.
4. **Los personajes no viven en la luz de la sala.** Tienen luz y sombra propias, elegidas a mano, y un halo claro. Así se leen sobre cualquier fondo.
5. **Formas suaves con puntas filosas.** Curvas gordas que terminan en garra, oreja, púa. Nada de esfera pegada a cilindro: las piezas se funden.
6. **Nada a escuadra.** Cada caja corre sus esquinas 2–3 cm, cada losa tiene su altura, cada remate está roto distinto.
7. **Animación trabada.** 24 cuadros por segundo de reloj, poses sostenidas de 2 a 9 cuadros, sin intermedios. Giro en 24 pasos. El desplazamiento sí es suave. La anticipación dura el doble que el golpe, el cuadro que se pasa dura 1 y el contacto se sostiene 5 o más.
8. **Historia en los objetos.** Pregunta de quién es el lugar y ponlo en piedra. La Perrera es de La Mano: hay estatuas suyas, mandíbulas en la puerta, platos de perro y jaulas.

## Las variantes

| | Maqueta gótica | Tinta callejera | Pesadilla PS1 |
|---|---|---|---|
| Sirve para | Salas de pelea, exploración, tácticos | Acción rápida, humor, jefes | Terror, misterio, raro |
| Cámara | Isométrica, sala recortada sobre negro | Isométrica más cerrada | Perspectiva de 58°, baja |
| Alto interno | 420 px | 560 px | 240 px |
| Contorno | 1 px, interiores suaves | 2 px, negro pleno | Ninguno |
| Sombras | 5 escalones con Bayer | 2 tonos con puntos de imprenta | 9 escalones, 22 niveles de color |
| Mundo | Piedra violeta, luz verde azulada, velas ámbar | Pizarra y rosa de imprenta | Violeta podrido y verde |
| Lo que la hace | Haces de luz y vitral en el piso | Silueta y pose | Vértices que tiemblan, niebla cercana |

## Medidas que funcionaron

- Sala de 18 × 14 m, muros de 7 m, protagonista de 2,3 m, jefe de 3,5 m de alto y 4 m de ancho.
- Desnivel de 1,5 m con escalera de 8 peldaños. Una diagonal cortada al frente deja ver que es una maqueta.
- Piso con contraste bajo en las juntas (oscurecer al 50 %), muros al 32 %: el piso es escenario de la pelea y tiene que callarse.
- 30 mil triángulos la sala entera, en una sola malla. Hasta 12 luces de vela.
- Aviso de golpe: aro fino y relleno tramado que deja ver las losas. Un disco plano mata el dibujo.
- Golpe normal: 0,07 s de pausa. Golpe fuerte: 0,15 s, estrella de 1,5 m, grito en pantalla.

## Síntoma y arreglo

| Se ve… | Suele ser… |
|---|---|
| Fuego verde o colores invertidos en lo que brilla | La curva de contraste recibe valores mayores a 1. Comprimir **antes** del contraste. |
| La luz entra por arriba del muro | Falta `tapaSol`. |
| El protagonista desaparece en lo oscuro | Subir su par de colores, no la luz de la sala. Revisar el halo. |
| El jefe flota | Se para en las puntas de los dedos. Acostarlo en el golpe (`ladeo`, `hunde`) y correr la sombra hacia los apoyos. |
| No se sabe dónde está el protagonista | `tapado: true` y más separación entre cuerpos. |
| La alfombra o el aro se pierden en el piso | Las losas suben más que el objeto. Tope de las losas en y ≤ 0. |
| Parece hecho de bloques de fábrica | Falta corrimiento de esquinas, remates rotos y tono distinto por pieza. |
| Se ve genérico | Falta el punto 8: nadie vive ahí. |
| Se ve folclórico u ornamental | Demasiados motivos y colores. Quitar hasta que quede uno. |
| La animación parece barata, no trabada | Poses flojas o todas con la misma duración. Exagerar la clave y variar cuánto se sostiene. |
| Un cuadro raro en el video | Mirar la tira cuadro a cuadro: casi siempre es una clave que cambió de pose y de orientación a la vez. |

## Formato de los modelos

`[{ id, nombre, alto, partes: [nombre], vp: base64 Uint8 (parte de cada vértice), tri: base64 Uint16, clips: [{ nombre, claves: [[pose, cuadros, etiqueta]] }], poses: [base64 Int16, metros × 4096] }]`, mirando a +z, menos de 8 m y de 65 mil vértices. El color va aparte: `{ parte: ['#luz', '#sombra'] }`.
