# SARNA: diseño del combate

**Fantasía:** una perra chica le gana a algo enorme mordiéndolo justo cuando se equivoca.

El método es reto primero: cada enemigo es una pregunta con una respuesta que conviene, y ningún botón resuelve todo.

## Verbos y lo que cuestan

| Verbo | Resuelve | Cuesta |
|---|---|---|
| Moverse | Salir de los avisos | Nada, y por eso las manitas y los dedos persiguen o apuntan adelante |
| Tajo (combo de 3) | Limpia manitas, devuelve uñas | El tercero pega 5 pero tarda 0,66 s; el puño lo para |
| Morder | Se prende de lo trabado y del puño; cada apretón arranca un pedazo | Quedas colgada: te pueden pegar. Suelto pega 1 |
| Dash | Atraviesa cualquier golpe | Carga única que vuelve en 0,62 s; no hace daño |

**Esquive justo:** cruzar un golpe en los primeros 0,2 s del dash devuelve la carga, frena el tiempo y deja el próximo tajo como remate (doble). **Rabia:** pegar la llena; llena, 5,5 s más rápida y ×1,5.

## Cada enemigo niega algo

| Enemigo | Castiga | Respuesta |
|---|---|---|
| Manita (naranja) | Quedarse quieta | Tajo |
| Dedo (rosa) | Alejarse: dispara adelante de donde vas | Devolver la uña con un tajo, o entrar con dash |
| Puño (azul) | Machacar tajo: lo para de frente y contesta | Morderlo, o rodearlo |
| La Mano: aplasta | Quedarse pegada | Alejarse; queda trabada |
| La Mano: barrido | La distancia media | Pegarse a ella |
| La Mano: embestida | Huir en línea recta | Hacerse a un lado: choca y queda trabada 2,5 s |
| La Mano: salto y anillos | Repetir el lugar | Moverse; cruzar el anillo con dash |

## Orden de los encuentros

Noche 1: manitas solas, después un dedo con manitas, después un puño con las dos, después La Mano. Las noches 2 y 3 repiten con más cantidad, más prisa y atacando de a tres. Después de cada tanda se elige 1 de 3 placas. La Mano llama ayuda al perder cada tercio de vida.

## Decisiones

- **DD-01** Vida corta (5) y avisos largos: se pierde por leer mal, no por reflejos de 100 ms.
- **DD-02** Ataques con imán: apuntan solos al blanco que conviene (el trabado primero). En el teléfono no se puede exigir puntería.
- **DD-03** Dos botones de daño con papeles distintos. El tajo es ritmo; la mordida es premio por leer.
- **DD-04** Como máximo dos chicos atacan a la vez (tres desde la noche 2). La dificultad sale de la mezcla.
- **DD-05** Matar mordiendo puede soltar un hueso (40 %): curarse obliga a acercarse.
- **DD-06** El dash corta cualquier acción. Los botones se recuerdan 0,24 s.
- **DD-07** SARNA se mueve suave; las manos avanzan a 12 pasos por segundo. El control nunca paga el estilo.

## Cómo se mide

`tests/sim.test.mjs` hace jugar al piloto con un solo verbo. Regla: con todo gana al menos 9 de 12; con uno solo, nunca más de 6.

Medido el 2026-12-28 con 24 semillas: todo 24, solo morder 7, solo tajo 2, solo dash 0. El piloto tiene reflejos perfectos, así que esto encuentra trampas de diseño, **no** dice qué tan difícil es para una persona. Falta jugarlo con gente: si la mayoría no pasa la noche 1 en tres intentos, subir `N.vida` o alargar los avisos; si nadie muerde, alargar `trabada`.
