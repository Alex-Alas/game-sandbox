# Game Sandbox

Espacio para experimentar con jueguitos web. Vite multi-página: cada juego vive en
`games/<nombre>/` y sus assets en `public/<nombre>/`. Para probarlo en web entrar a [https://alex-alas.github.io/game-sandbox/](https://alex-alas.github.io/game-sandbox/)

```bash
npm install
npm run dev      # http://localhost:5173  (hub con la lista de juegos)
npm run build    # salida en dist/
```

La portada (`index.html`) muestra un póster y un loop de gameplay de cada juego; se regraban con
`node tools/hub-media.mjs` (con `npm run dev` corriendo; detalles en CLAUDE.md).

## Juegos

### ASCENSO — `games/ascenso/`
Shooter de movimiento en primera persona, para teclado y ratón. Three.js, todo procedural (castillo, sonido y música).

- **Historia**: el pueblo pidió un día más largo, el castillo lo fabricó y quedó tan bien que no sabe acabarse.
  Los cuatro que lo hicieron suben a quitarle lo que le pusieron. Un cuaderno junta herramientas vencidas y hojas sueltas.
- **Juego**: subí un castillo distinto en cada partida antes de que se vaya la luz. El reloj se recupera peleando
  y moviéndote con estilo; cuatro regiones, cuatro jefes y, arriba, el Día.
- **Clases**: Afilador (sable, desvío y gancho), Fogonera (salto de cohete y planeo), Relojero (una rueda a la que
  se lanza) e Hilandera (tiende hilos por los que se desliza), cada una con dos armas y su final. 61 mejoras acumulables.
- **EL TEMPLE**: rieles y cadenas, una región inundada con marea, salas selladas, juramentos y un castillo del día.
- **Infinito**: sin barra de vida, el tiempo es la vida; el castillo sigue brotando y el puntaje es estilo × altura.

Depuración: `__ascenso.jugar(clase, semilla, opciones)`, `bot(true)`, `avanzar(seg)`, `estado()`; F1 abre los números.

### DRAWN APART — `games/daybreakers/` (se juega en `/games/drawn-apart/`)
Versión alternativa de ASCENSO: el mismo juego de movimiento con otra historia y todo el arte nuevo, más colorido y caricaturesco.

- **Historia**: el castillo rezó tanto que el sol bajó a escuchar y ya no lo dejaron irse. Siempre es mediodía, y todo
  lo que servía para rezar se despertó con alma propia. Cinco suben a ponerle la luna encima.
- **Arte**: quince criaturas de mazmorra que se quedaron sin noche y seis jefes que son objetos con alma; piel pintada cuadro por cuadro e imagen nítida; un color por región. Guía en `ARTE.md`.
- **Los cinco**: Edgewise (sable), Firebrand (cohetes), Clockwise (rueda), Loominary (hilos) y Wicked (velas).
- **Modos**: Anochecer, Presagio, Sin fin, castillo del día y partida de a dos por enlace.

Depuración: `__daybreakers.jugar(clase, semilla, opciones)`, `bot(true)`, `avanzar(seg)`, `estado()`.

### LUCERO — `games/lucero/`
Match-3 por niveles al estilo saga, todo procedural en Canvas 2D (gemas, efectos y música por código).

- **Juego**: deslizá (o tocá dos) gemas para alinear 3 iguales. 4 en línea crean una **cometa**, una L/T
  una **nova**, un cuadrado 2×2 una **luciérnaga** y 5 en línea un **lucero**; tocá o mové un especial para
  dispararlo y juntá dos para combinarlos. Metas por nivel: juntar gemas, disipar niebla, romper rocas
  lunares, derretir escarcha y bajar estrellas fugaces. Lo que sobra al ganar se vuelve una lluvia de cometas.
- **Progreso**: mapa sin fin por regiones con dificultad en serrucho (DIFÍCIL / SÚPER DIFÍCIL), 1 a 3
  estrellas por nivel, vidas que se recargan, +5 movimientos con monedas, potenciadores que se desbloquean
  de a uno, racha de victorias con especiales gratis, regalo diario de 7 días, misiones del día, cofres y
  un cielo de constelaciones que se enciende con las estrellas ganadas.
- **Niveles**: generados y calibrados con un bot (`tools/simrun.mjs`); los primeros 300 vienen en una tabla.

Depuración: `__lucero.play(n)`, `auto(true)`, `speed(k)`, `state()`.

### ELYTRA — `games/elytra/`
Vuelo con alas en tercera persona + ragdoll físico. Three.js + Rapier (WASM).

- **Vuelo**: gravedad + arrastre cuadrático + redirección de la velocidad hacia el morro.
  W pliega (picado), S frena y cierra el giro, ESPACIO aletea (rescata pérdidas),
  A/D tonel lateral, SHIFT impulso. Corrientes térmicas, efecto suelo, rebote en el agua,
  roce contra paredes (choque solo si el impacto es frontal/fuerte), recarga de energía
  volando pegado a la roca.
- **Ragdoll**: cuerpos rígidos Rapier por cada parte del personaje (cabeza, torso, brazos,
  piernas, alas), articulaciones con límites angulares y "tono muscular" que se relaja,
  CCD, cámara lenta al impacto, sonido/polvo por golpe y marcador de daño/fracturas.
  Chocar contra las columnas de las ruinas las derriba. `X` para soltarse en el aire.
- **Mapa** (4×4 km): llanura de agujas, macizo nevado, cañón con puentes y arcos,
  anillo de piedra, ruinas, islas flotantes, lago y valle. Circuito de 23 puertas
  (~1 min por vuelta) con cronómetro, parciales y récord local. El terreno se talla
  automáticamente para que el recorrido siempre sea volable.

Créditos de assets en [games/elytra/CREDITS.md](games/elytra/CREDITS.md).

Depuración desde la consola: `__elytra.advance(seg)` simula sin rAF,
`__elytra.probePath()` comprueba que los tramos entre puertas estén libres.

### DOWNCASTLE — `games/downcastle/`
*Friendslop* para el teléfono, en vertical y con una mano: de 2 a 4 aventureros atados con una
cuerda elástica bajan por las entrañas de un castillo mágico, al estilo Downwell. Canvas 2D pixelado.

- **Controles**: inclinar para moverse; toque = saltar (en el suelo) o disparar las botas-cañón
  (en el aire); mantener = ancla (junto a una pared o en el suelo) o ráfaga; deslizar ↑ = tirón a
  tus vecinos de cuerda; deslizar ↓ = picada. Alternativa por arrastre en Ajustes.
- **Cuerda**: elástica hasta 2× su largo y rígida desde ahí; el rebote bungee devuelve la energía.
  Anclarse frena a los que cuelgan; el tirón salva (o sabotea).
- **Criaturas**: malvadas (goblin, diablillo; contorno rojo), neutrales (cubo gelatinoso que atrapa;
  violeta punteado) y buenas (hada que cura o recarga, y se enoja si le disparan; turquesa).
- **Run**: tramos procedurales cada vez más largos, gemas del equipo, premios sociales al final de
  cada tramo (Ancla de Hierro, Bungee de Oro, Fuego Amigo…) y nota de 1 a 5.
- **Red**: salas de 4 letras con link `?sala=ABCD` y QR. El anfitrión simula; en desarrollo el
  relay vive en el mismo servidor de Vite (`npx vite --host` para jugar con teléfonos en la Wi-Fi).
  En producción usa un Worker de Cloudflare con Durable Objects (`games/downcastle/server/`,
  se despliega a mano con `npx wrangler deploy`).

Sin red: «Jugar solo con bots» o `?solo=1`. Depuración: `__downcastle.bots(n)`, `advance(seg)`,
`state()`, `seed(s)`, `auto(on)`. Créditos en [games/downcastle/CREDITS.md](games/downcastle/CREDITS.md).

### ABISMO — `games/abismo/`
Roguelite dentro de roguelite, survivor vertical para teléfono. Morí, elegí una reliquia permanente,
volvé más fuerte. Matá al Guardián y arrancá el NG+. Arte ocultista pulp procedural en Canvas 2D
(tinta casi negra sobre pergamino, oro para el peregrino, bermellón para lo que duele); sin assets.

- **Tres sistemas que se cruzan.** (1) **DASH**: dos cargas con i-frames; atravesar a un enemigo lo
  **marca** y la marca sube el daño 65 % y suelta almas extra — el Bruto y el Verdugo solo se abren
  así. (2) **ARENA DEL RELOJ**: los dashes perfectos (esquivar en el último instante) y las marcas
  cargan arena; gastarla **DILATA el tiempo** (la tinta al 32 %, el peregrino al 88 %). (3) **El
  Guardián**: pelea por patrones rotativos y telegrafiados (rayo que cortan los pilares, barrido en
  cono, nova de proyectiles, invocación) y queda con el **núcleo expuesto** después de cada ataque:
  ahí recibís el doble. Tres fases; en la última el círculo se cierra.
- **Enemigos con respuesta propia.** Sombra (persigue), Rapaz (telegrafía y embiste), Cuspidista
  (dispara a distancia), Espiral (explota al morir), Bruto (frente blindada) y Verdugo (escudo que
  solo rompe la marca).
- **Run**: 6 armas (Púa, Litania, Cadenas orbitales, Runas, Campana, Leviatán), 9 pasivas, críticas,
  imán de almas, combo. Al subir de nivel elegís 1 de 3 cartas (teclas 1/2/3). El jefe aparece a los
  120 s y su vida se calibra con tu DPS: la pelea dura lo mismo con cualquier build.
- **Descenso (exterior)**: al morir o vencer elegís 1 de 3 reliquias permanentes (16; las de NG+ se
  desbloquean venciendo). Cada muerte sube la Corrupción. Cofre por Descenso y misiones diarias.
- **Persistencia** localStorage `abismo.save`. Sin cuenta ni nube. Cámara que sigue al peregrino,
  hit-stop, sacudón, telegrafías y sonido procedural (el filtro global se cierra al dilatar).

Depuración: `__abismo.start()`, `advance(seg)`, `state()`, `sim()`, `save`, `showcase()`.

### CHISPAZO — `games/chispazo/`
Arcade de paneles para el teléfono, en la línea de los juegos de multitarea con interfaces (y del ritmo
de WarioWare): un tablero de seis paneles neumórficos que se encienden y cada uno pide una acción con
su propio tiempo. La interfaz es el juego: todo es DOM, SVG y un canvas de chispas, sin imágenes.

- **Ronda 1, de a uno**: la cámara vuela al panel, la orden se enciende en neón rojo («¡GIRA!») y la
  mecha dorada del borde se consume. **Después, multitarea**: 2–3 paneles vivos a la vez.
- **¡CHISPAZO!**: con los seis resueltos sube el multiplicador, se recarga la energía y el tablero se
  baraja con paneles nuevos. La energía baja sola; acertar la recarga y fallar le arranca un trozo.
- **9 paneles**: palancas (igualar luces), perilla con detentes, deslizador, botón para machacar,
  cables con comba, teclado de secuencia, giroscopio (inclinar el teléfono), botón rojo («no toques»)
  y voltear el teléfono. El tablero se reacomoda solo al girar la pantalla (2 × 3 ↔ 3 × 2).
- **Hecho para el teléfono**: todo cabe sin scroll en las dos orientaciones, pantalla completa siempre
  a mano, vibración y sonido procedural. Si el teléfono no sostiene ~42 cuadros, baja solo a calidad
  liviana. Estilo y reglas de diseño en [games/chispazo/DESIGN.md](games/chispazo/DESIGN.md).

Depuración: `__chispazo.start()`, `auto(on)` (piloto automático con dedo fantasma), `win()`, `fail()`,
`showcase()`; `?vitrina=1`, `?lite=1`, `?hd=1`. Créditos en [games/chispazo/CREDITS.md](games/chispazo/CREDITS.md).
