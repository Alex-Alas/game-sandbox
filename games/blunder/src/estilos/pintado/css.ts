// HUD, título y pantallas de «pintado»: la identidad es de libro ilustrado a la luz de una vela. Piedra azul noche con borde de oro
// viejo, esquinas redondas, pergamino para el botón principal y musgo bajo el logo. NO se cambia el tamaño, el lugar ni el espesor
// de nada medido por el presupuesto de texto (docs/superpowers/arte/PRESUPUESTO-TEXTO.md): solo color, fondo, sombra, radio y la
// tipografía de los títulos (el texto chico del HUD sigue siendo el monoespaciado del sistema). Los colores de señal no se tocan.
const B = 'body[data-estilo="pintado"]';
const SERIF = `'Palatino Linotype', 'Book Antiqua', Palatino, 'URW Palladio L', 'P052', Georgia, 'DejaVu Serif', serif`;
export const CSS_PINTADO = `
${B} { background: #0a0f2c; color: #f0e8d2; }
${B} button { background: linear-gradient(#566079, #3f4862); border-color: #8f9ab8aa; border-radius: 10px; color: #f3ecd8; text-shadow: 0 1px 0 #0006; box-shadow: inset 0 1px 0 #ffffff26, 0 2px 0 #0a0f2c; }
${B} button:hover { border-color: #e3c27acc; }
${B} button.big { background: linear-gradient(#f4e8c4, #dcc690); color: #2a1b0e; border-color: #8a6a34; text-shadow: 0 1px 0 #fff8; letter-spacing: .12em; box-shadow: inset 0 1px 0 #fff9, 0 2px 0 #5b4220, 0 6px 14px #0008; }
${B} button[aria-pressed=true], ${B} button[aria-selected=true] { background: linear-gradient(#efc978, #d19f45); border-color: #efc978; color: #2a1b0e; text-shadow: none; }
${B} input[type=range], ${B} input[type=checkbox] { accent-color: #d9a94f; }
${B} #corner button { background: #0c1236cc; border-radius: 50%; }
/* HUD: barras de vidrio azul noche con borde de oro viejo; la señal (Calma, fuego, dorado) conserva sus colores */
${B} .bar { background: #080c26b8; border-color: #c9a35a66; border-radius: 6px; box-shadow: inset 0 1px 2px #0008; }
${B} .bar > i { background: linear-gradient(#f4ecd4, #d8cfb2); }
${B} #eval { background: #0b1030; border-color: #c9a35a66; border-radius: 6px; }
${B} #evalfill { background: linear-gradient(90deg, #f4ecd4, #d8cfb2); }
${B} #eval::after { border-top-color: #c9a35a99; }
${B} #table { background: #0b1030c4; border-radius: 8px; box-shadow: inset 0 -1px 0 #c9a35a44; }
${B} #table em { color: #e8a778; }
${B} #read { color: #ffa392; }
${B} #banner { color: #d7ccae; }
${B} #toast { background: #0a0f2cee; border-radius: 9px; border-color: #c9a35a77; box-shadow: 0 3px 10px #0009; }
${B} #toast[data-tono] { border-color: color-mix(in srgb, var(--tc) 60%, transparent); }
${B} #stamp b { background: #0a0f2ce0; border-radius: 12px; font-family: ${SERIF}; font-weight: 900; box-shadow: 0 4px 14px #000a, inset 0 0 0 1px #ffffff1c; }
${B} #stamp span { color: #f0e8d2; }
${B} #notes, ${B} #ticker { background: #0d1334d6; border-color: #8f9ab855; border-radius: 9px; }
${B} #notehead { color: #d7ccae; border-bottom-color: #8f9ab833; }
${B} .nt .sd.n { color: #9aa0b8; } ${B} .nt.n .tx { color: #c0bdb0; }
/* Pantallas y tarjetas: piedra pintada con el borde de oro viejo */
${B} .screen { background: #080d28cc; }
${B} .card { background: linear-gradient(#1a2150f2, #111739f5); border-color: #c9a35a66; border-radius: 16px; box-shadow: 0 10px 30px #000a, inset 0 0 0 1px #ffffff10; }
${B} .card h2 { font-family: ${SERIF}; font-weight: 900; color: #f3e6c0; text-shadow: 0 2px 0 #00000088; }
${B} .card h3, ${B} #menu h3, ${B} #cmore summary { color: #e8c27a; }
${B} .stats b { color: #e8c27a; }
${B} .help, ${B} #title .tag, ${B} .runinfo { color: #cfc8b4; }
${B} .log { background: #0a0f2c; border-color: #8f9ab833; border-radius: 8px; }
${B} .cls { background: #151c46cc; border-radius: 12px; }
${B} .cls[aria-checked=true] { border-color: #e8c27a; box-shadow: 0 0 0 1px #e8c27a66, 0 0 14px #e8c27a33; }
${B} .pick, ${B} .door { background: #171f4c; border-radius: 12px; }
${B} .pick[aria-pressed=true] { background: linear-gradient(#efc978, #d19f45); }
${B} #menu .panel { background: #111739; border-radius: 14px; }
/* Logo: letras gordas pintadas a mano, borde oscuro, relieve de oro viejo y un lecho de musgo debajo; el «!» en terracota */
${B} #title { background: linear-gradient(90deg, #080d28f2 0%, #080d28b8 55%, #080d2830 100%); }
${B} .card h1 { font-family: ${SERIF}; font-weight: 900; letter-spacing: .015em; color: #f6e8bf; -webkit-text-stroke: .045em #20140a; paint-order: stroke fill; text-shadow: 0 .04em 0 #9a7233, 0 .08em 0 #6e4f22, 0 .12em 0 #46301a, 0 .17em .06em #000a, 0 0 .55em #ffb45e44; position: relative; }
${B} #title h1::after { content: ''; position: absolute; left: .02em; right: .02em; bottom: -.07em; height: .1em; min-height: 5px; max-height: 8px; border-radius: 8px; background: radial-gradient(circle at 12% 40%, #8ba653 0 18%, transparent 20%) 0 0 / 22px 100%, radial-gradient(circle at 60% 55%, #5d7a37 0 22%, transparent 24%) 0 0 / 30px 100%, #4a6430; opacity: .92; }
${B} #title h1 em, ${B} #dead h1 { color: #ee8d5c; font-style: normal; }
${B} #dead h1 { color: #e0644e; text-shadow: 0 .05em 0 #4a1a12, 0 .1em 0 #20140a, 0 0 .5em #e0644e44; }
${B} #clear.won h2 { color: #efc978; }
${B} .door.jefe { background: #2a1420; border-color: #d9604f; } ${B} .door.jefe b { color: #f08a76; }
${B} .analysis { border-left-color: #d9604f; background: #d9604f14; }
`;
