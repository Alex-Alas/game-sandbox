// El HUD y las pantallas del Templo pixel: esquinas rectas, marcos de píxel (sombra dura sin desenfoque), azul-violeta casi negro en los
// fondos y marfil lila en los textos. Cuida el PRESUPUESTO DE TEXTO: no cambia tamaños de letra, bordes (grosor), paddings ni posiciones
// del HUD; todo lo que agrega es color, forma (radio 0) y sombras (box-shadow / text-shadow no ocupan lugar). El logo lo pone logo.ts.
export const CSS = /* css */`
body[data-estilo="pixel"] { background: #0d0b18; color: #e0dae6; -webkit-font-smoothing: none; font-smooth: never; text-rendering: optimizeSpeed; }
body[data-estilo="pixel"] canvas#game { image-rendering: pixelated; }
body[data-estilo="pixel"] button { border-radius: 0; background: #1d1b3a; border-color: #5d5887; box-shadow: 0 2px 0 #07060f; }
body[data-estilo="pixel"] button:active { box-shadow: none; transform: translateY(2px); }
body[data-estilo="pixel"] button.big { background: #e0dae6; color: #14122a; border-color: #e0dae6; box-shadow: 0 4px 0 #5d5887, 0 6px 0 #07060f; }
body[data-estilo="pixel"] button[aria-pressed=true], body[data-estilo="pixel"] button[aria-selected=true] { background: #f2c14e; color: #14122a; border-color: #f2c14e; }
body[data-estilo="pixel"] #corner button { border-radius: 0; background: #0d0b18cc; }
/* Barras: de vida y de Calma en segmentos, marco de píxel */
body[data-estilo="pixel"] .bar { border-radius: 0; background: #14122acc; border-color: #5d5887; box-shadow: 0 2px 0 #07060f; }
body[data-estilo="pixel"] .bar > i { background-image: repeating-linear-gradient(90deg, transparent 0 5px, #14122a99 5px 6px); }
/* La vida en números: letra de tinta con halo crema de 1 px (la mezcla «difference» del gris se rompía contra los segmentos: «100» se
   leía «1C0»; la letra clara con contorno oscuro quedaba a 1,07:1 del relleno). Sobre el relleno crema la letra oscura contrasta
   sola; sobre la parte vacía (oscura) la sostiene el halo, que además tapa las divisiones de los segmentos alrededor de cada letra */
body[data-estilo="pixel"] #hptxt { mix-blend-mode: normal; filter: none; color: #0d0b18; text-shadow: 1px 0 #e9e3d0, -1px 0 #e9e3d0, 0 1px #e9e3d0, 0 -1px #e9e3d0, 1px 1px #e9e3d0, -1px -1px #e9e3d0, 1px -1px #e9e3d0, -1px 1px #e9e3d0; }
body[data-estilo="pixel"] #eval { border-radius: 0; background: #14122a; border-color: #7873a3; box-shadow: 2px 2px 0 #07060f; }
body[data-estilo="pixel"] #evalfill { background: #e0dae6; }
body[data-estilo="pixel"] #table, body[data-estilo="pixel"] #ticker { border-radius: 0; background: #0d0b18e0; box-shadow: 0 2px 0 #07060f; }
body[data-estilo="pixel"] #table em { color: #ae6f9b; }
body[data-estilo="pixel"] #free, body[data-estilo="pixel"] #evaltxt, body[data-estilo="pixel"] #token, body[data-estilo="pixel"] #boss, body[data-estilo="pixel"] #banner { text-shadow: 1px 1px 0 #07060f; }
body[data-estilo="pixel"] #read { text-shadow: 1px 1px 0 #07060f; }
body[data-estilo="pixel"] #blunderbar { border-radius: 0; box-shadow: 0 2px 0 #07060f; }
/* Aviso y sello: fondo indigo, borde del color de su señal, sombra dura */
body[data-estilo="pixel"] #toast { border-radius: 0; background: #0d0b18f0; box-shadow: 0 2px 0 #07060f, inset 0 0 0 1px #07060f; }
body[data-estilo="pixel"] #stamp b { border-radius: 0; background: #0d0b18f0; box-shadow: 4px 4px 0 #07060f; text-shadow: 2px 2px 0 #07060f; }
body[data-estilo="pixel"] #stamp span { text-shadow: 1px 1px 0 #07060f; }
/* Partida anotada */
body[data-estilo="pixel"] #notes { border-radius: 0; background: #0d0b18dc; border-color: #5d588799; box-shadow: 2px 2px 0 #07060f; }
body[data-estilo="pixel"] .nt .why, body[data-estilo="pixel"] .a2 { color: #7fd8ff; }
/* Pantallas: título, pausa, sala limpia, muerte, ajustes */
body[data-estilo="pixel"] .screen { background: #0d0b18d8; }
body[data-estilo="pixel"] #title { background: linear-gradient(90deg, #0d0b18f5 0%, #0d0b18b8 55%, #0d0b1830 100%); }
body[data-estilo="pixel"] .card { border-radius: 0; background: #14122af2; border-color: #5d5887; box-shadow: 4px 4px 0 #07060f; }
body[data-estilo="pixel"] #title .card { background: none; box-shadow: none; }
body[data-estilo="pixel"] .card h2 { text-shadow: 2px 2px 0 #07060f; }
body[data-estilo="pixel"] .card h3, body[data-estilo="pixel"] #menu h3, body[data-estilo="pixel"] #cmore summary { color: #cdc6d8; }
body[data-estilo="pixel"] .log, body[data-estilo="pixel"] .cls, body[data-estilo="pixel"] .pick, body[data-estilo="pixel"] .door, body[data-estilo="pixel"] .runinfo .tk { border-radius: 0; }
body[data-estilo="pixel"] .cls { background: #14122acc; }
body[data-estilo="pixel"] .cls[aria-checked=true] { box-shadow: 0 0 0 1px #f2c14e, 2px 2px 0 #07060f; }
body[data-estilo="pixel"] .pick, body[data-estilo="pixel"] .door { background: #1d1b3a; }
body[data-estilo="pixel"] .door.jefe { background: #2a1230; }
body[data-estilo="pixel"] #menu .panel { border-radius: 0; background: #14122a; border-color: #5d5887; box-shadow: 4px 4px 0 #07060f; }
body[data-estilo="pixel"] .analysis { background: #ff3b3014; }
/* Logo: la imagen la fabrica logo.ts (variables --logo y --logo-rojo) y se ve a un factor entero de píxeles.
   El texto «BLUNDER!» sigue en el DOM a 28 px (lector de pantalla, selección) pero transparente: lo que se ve es la imagen */
body[data-estilo="pixel"] .card h1 { font-size: 28px; line-height: 1; overflow: hidden; white-space: nowrap; letter-spacing: 0; color: transparent; display: block; width: calc(var(--lw, 100) * var(--lp, 4px)); height: calc(var(--lh, 22) * var(--lp, 3px)); background: var(--logo) no-repeat 0 0 / 100% 100%; image-rendering: pixelated; }
body[data-estilo="pixel"] #dead h1 { background-image: var(--logo-rojo); transform: none; color: transparent; text-shadow: none; }
body[data-estilo="pixel"] #title h1 em { color: transparent; }
body[data-estilo="pixel"] .card .head h1 { flex: none; }
@media (max-height: 520px) { body[data-estilo="pixel"] .card h1 { --lp: 2px; } }
`;
