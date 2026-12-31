# STAND-OFF-LIMITS

Código en `games/standofflimits/`. Las reglas comunes están en el `CLAUDE.md` de la raíz. Party game de duelos: quien pierde pone un pretexto y se vuelve verdad. Diseño y decisiones en `DISENO.md`, brief en `BRIEF.md`, referencias en `INVESTIGACION.md`. `index.html` es el juego; `libro.html`, el libro de presentación (entra al build por `extras` de `vite.config`).

## Simulación (pura, Node la corre)

- `src/datos.js`: todo el inventario. `arma(pretextos, rumores)` da los números finales. `src/sim.js` a 30 Hz, azar por semilla: `crea`, `paso(s, entradas)`, `juega`. Sin entrada para alguien, lo maneja `bot.js`. Sucesos en `s.ev`.
- **Un modo nunca pregunta por un pretexto ni al revés.** Número nuevo en `BASE` = usarlo en la sim y anotarlo con `usa(j, 'clave')`.
- Dos `bandos` = equipos; más de dos = todos contra todos, uno por bando (solo los modos `equipos: 'todos'`). El modo `pueblo` es Dicen-Que: no se gana, el que se cae llueve, y `ARENAS.pueblo` trae casas, trampolines (`salto`, parábola exacta) y cancha.
- Las formas de los objetos de la sim son fijas (V8). Tras tocar `datos`, `sim`, `bot` o `arenas` de modo que cambien partidas de dos bandos: `node games/standofflimits/tools/integra.mjs 160 --escribe` (~4 min).
- `src/cuento.js`: qué capítulo toca, quién pone pretexto, qué tres cartas salen. Tampoco dibuja.

## Juego (`src/juego/`)

- `anfitrion.js` manda: fases `pueblo → anuncio → juego (→ caida) → fin → pretextos → … → final`, asientos y validación de lo que llega. Jugar solo es lo mismo con un invitado. `partido.js`: `Local` y `Remoto` (predice tu cuerpo con `mueve`, interpola a los demás) con la misma cara. `foto.js`: estado compacto; un campo nuevo de la sim que se vea o se prediga va ahí. `red.js`: salas de 4 sobre el servidor de DOWNCASTLE; subí `PROTO` si cambia el protocolo.
- `dibujo.js`: cartel del Oeste entintado, un material para todo (`pinta`). Lo caro se hace una vez por lugar en `creaHorno`: sombra del sol y mapa de alturas para los rincones oscuros; por cuadro solo se redibuja la sombra de los personajes. Contorno = la misma malla inflada y de espaldas (`contorno`); `sinTinta` la quita en piezas planas del piso y `viento` mueve la tela. Niveles 0 Boceto (sin contorno del decorado), 1 Libro, 2 Lujo (`creaRevelado`: resplandor y viñeta). Presupuesto en Libro: 60 dibujos y 240 mil triángulos, contorno incluido.
- **Identidad: grabado popular a color.** Nada se sombrea con degradado: la luz se corta y la sombra lleva líneas talladas que siguen la forma (`gubia()` en `dibujo.js`; el paso se ajusta solo a la distancia). `tela` en cada pieza dice de qué está hecha: 1 paño, 2 cuero, 3 metal, 4 pelo o pluma, 5 escama, 6 madera, 7 vidrio. `Obra.quieto` marca lo rígido (brazo, arma, espalda), que no camina ni ondea.
- **Cuenteros y ropero:** `src/libro/cuenteros.js` arma cada cuerpo sobre un esqueleto común (cabeza, gorro, pies, hombro, espalda); `src/libro/ropero.js` dibuja las prendas y `src/ropa.js` es su lista (pura: la valida el anfitrión). La ropa es solo apariencia. Prenda nueva = una línea en `ropa.js`, su dibujo en `ropero.js` y `node games/standofflimits/tools/vinetas.mjs ropa`; hay prueba. Modelado fino: `tubo`, `manto` y `en` de `Obra`. Cada cuentero ronda 8 a 13 mil triángulos sin contar el contorno.
- `chispas.js`: efectos dibujados (una lámina de 16 y dos mallas). `atrezo.js`: utilería por lugar; va en las orillas, arriba o pegada al piso, porque no choca. `Obra.rico` le pone toldos, barandas y macetas a las casas solo en el juego, no en el libro.
- **La cámara es regla del modo** (`CAMARAS` y `CAMPO` en `cuento.js`): misma vista y mismo campo para todos, sin opción que dé ventaja. Lo que elige cada quien (y la tecla V) vale solo en el pueblo.
- `vista.js`: cámara, actores y efectos; solo lee. `adornos.js`: lo que se nota de cada pretexto en el cuerpo (uno por pretexto, con prueba). `pueblo.js`: `PUNTOS` (dónde pararse y qué abre) y juguetes que solo existen en cada pantalla (piano, campana, botellas, gallinas).
- **La mira no salta** (con prueba): `raton.js` bota el movimiento falso que nadie hizo, sin recortar giros rápidos; la captura pide `unadjustedMovement` y se reintenta si falla. `camara.js` acerca la cámara mirando también a los lados, para que una esquina no la jale de golpe.
- **Estado a la vista:** los arcos de `#mira` (soga y «¡Mentira!») salen de `estado()` en `hud.js`; `enlazables()` de `sim.js` es la misma regla que usa la soga. `avisa()` en `vista.js` dibuja quién niega, quién quedó enlazado y, desde arriba (`maqueta`), la guía de tiro; ahí la puntería es plana (`apuntaPlano`).
- `ajustes.js`: cada opción es un dato de `GRUPOS`; de ahí salen la calibración y el menú. `entrada.js`: acciones reasignables, mando, dedos, y giro sin captura de ratón si el navegador la niega. `aprende.js`: la lección, que espera a que hagás cada cosa.
- `notas.js`: notas con contexto, en el equipo + la sala + libreta compartida (tabla `sol_notas` del proyecto «downcastle» de Supabase, esquema en `tools/notas.sql`; pública: cualquiera lee y agrega, nadie cambia ni borra. Apagada en `localhost` y red local. El plan gratis pausa el proyecto si pasa días sin uso: ahí las notas quedan solo en el equipo hasta que se reactive). Todo texto ajeno pasa por `sana` y `esc`.
- **Interfaz** (`juego.css`, bloques del final): cartel impreso, menú a brochazos (`tipo: 'menu'`), tablón (`tablon`), naipes (`naipes`), «Se busca» en carrusel y agujeros de bala para medir. Las imágenes salen de los modelos del juego: `vinetas.js` (una escena por pretexto) y `tools/vinetas.mjs` las hornea a `public/standofflimits/` (color, linograbado `-s` y un cartel por lugar). Pretexto o lugar nuevo = volver a hornear; hay prueba.
- Decorado nuevo: nada flota. Los faroles cuelgan de algo (`farol(..., cuelga)`), las flores tocan la maceta y las ruedas van semienterradas.
- `window.__standofflimits`: `manual = true` y `avanza(seg, paso)` para capturas, `piloto = true` juega solo, `J.manda({ t: 'empieza', reglas, suelta })`, `hojas.abre(hojas.saloon)`. URL: `?ya` salta la calibración, `?calidad=0..2` la fija (sin ajuste automático), `?sala=ABCD`, `?ws=`, `?tactil`.
- No guardés archivos mientras graba o prueba un navegador: Vite recarga la página.

## Libro (`src/libro/`)

- `piezas.js` (la clase `Obra`), `cuenteros.js` y `ropero.js`, `partida.js` (diorama y decorado por modo en `VISTE`, que también usa el juego), `escena.js`, `main.js`. La Mera Verdad es el uniforme `verdad.uR`.
