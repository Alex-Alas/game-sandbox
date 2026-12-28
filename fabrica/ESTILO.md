# Guía de estilo

## Lo que comparten los estilos góticos (y casi todo vale para el resto)

1. **Oscuro con un camino de luz.** Medido en 20 referencias: 16 tienen luminancia media por debajo del 30 %. Objetivo de una captura: media 14–25, mediana 10–20, percentil 95 entre 35 y 60.
2. **Dos familias de color vecinas y un acento.** En 14 de 20, dos tonos contiguos llevan el 70 % del color. El acento es de alguien: rojo de SARNA, amarillo ácido de La Mano. No se usa en el decorado salvo para señalar el camino.
3. **La luz cuenta.** Ventana, vela, portal. Cada charco de luz está por algo: marca al enemigo, la salida o un objeto.
4. **Los personajes no viven en la luz de la sala.** Tienen luz y sombra propias, elegidas a mano, y un halo claro. Así se leen sobre cualquier fondo.
5. **Formas suaves con puntas filosas.** Curvas gordas que terminan en garra, oreja, púa. Nada de esfera pegada a cilindro: las piezas se funden.
6. **Nada a escuadra.** Cada caja corre sus esquinas 2–3 cm, cada losa tiene su altura, cada remate está roto distinto.
7. **Stop motion: duplicar y separar.** Cada pose clave se pone **dos veces**: la segunda copia la mantiene quieta y la siguiente pose queda separada. Sin la copia, el motor rellena el hueco y el personaje flota. En el kit: `MOV.sosten` = 0,72 (la pose está quieta el 72 % de su clave y el salto dura el resto), reloj de 24, poses de 2 a 9 cuadros, giro en 24 pasos y enemigos que avanzan a 12 por segundo. Quien juega se desplaza suave: el control no paga el estilo. La anticipación dura el doble que el golpe, el cuadro que se pasa dura 1 y el contacto se sostiene 5 o más. Las poses tienen que ser exageradas: como se quedan quietas, una floja se nota.
8. **Historia en los objetos.** Pregunta de quién es el lugar y ponlo en piedra. La Perrera es de La Mano: hay estatuas suyas, mandíbulas en la puerta, platos de perro y jaulas.

## Los once estilos

Los valores están en `kit/variantes.js`; la técnica tomada de cada referencia, en `referencias.json`.

| Estilo (id) | Sirve para | Lo que lo hace | Cuidado con |
|---|---|---|---|
| Maqueta gótica (`maqueta`) | Salas de pelea, exploración, tácticos | Isométrica recortada sobre negro, haces y vitral en el piso, 5 escalones | Que el piso no compita: juntas al 50 % |
| Tinta callejera (`tinta`) | Acción rápida, humor, jefes | Contorno de 2 px, dos tonos, puntos de imprenta | Líneas interiores de más |
| Pesadilla PS1 (`ps1`) | Terror, raro | 240 px, vértices que tiemblan, niebla cerca, 22 niveles | Enemigos que tapan: usar `uVelo` |
| Catedral roja (`roja`) | Jefes, finales | Dos colores; ventanal a contraluz; solo el fuego se salva | El personaje necesita halo claro |
| Cuento pintado (`cuento`) | Aventura, narrativa | Óleo, siluetas adelante, niebla verde atrás | Cristales quemados a blanco |
| Medianoche 98 (`medianoche`) | Exploración, plataformas | Cielo violeta, brillo de plástico, ventanas amarillas | Luz de más: el plástico se lava |
| Damero onírico (`damero`) | Rompecabezas, surrealista | Ajedrez, esferas, vórtice, tubo de TV | El personaje se pierde sobre blanco |
| Píxel al ocaso (`crepusculo`) | Tácticos, plataformas isométricas | Quince colores exactos, bruma por altura | Oscuros muy negros rompen la paleta |
| Verde enfermo (`verde`) | Terror doméstico | Ojo de pez, una sola familia verde, grano | Zona chica: pocos enemigos |
| Barrio a pleno sol (`sol`) | Deportes, carreras, comedia | Sombras turquesa secas, cielo azul, tinta fina | Todo claro: el acento va en el personaje |
| Taller de facetas (`taller`) | Mostrar modelos, prototipos | Caras planas visibles, fondo de estudio | No es un lugar: a un juego le falta mundo |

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
| La animación flota | Falta duplicar la pose (`sosten` en 0) o el clip se está interpolando por otro lado. |
| La animación parece barata, no trabada | Poses flojas o todas con la misma duración. Exagerar la clave y variar cuánto se sostiene. |
| Un cuadro raro en el video | Mirar la tira cuadro a cuadro: casi siempre es una clave que cambió de pose y de orientación a la vez. |

## Formato de los modelos

`[{ id, nombre, alto, partes: [nombre], vp: base64 Uint8 (parte de cada vértice), tri: base64 Uint16, clips: [{ nombre, claves: [[pose, cuadros, etiqueta]] }], poses: [base64 Int16, metros × 4096] }]`, mirando a +z, menos de 8 m y de 65 mil vértices. El color va aparte: `{ parte: ['#luz', '#sombra'] }`.
