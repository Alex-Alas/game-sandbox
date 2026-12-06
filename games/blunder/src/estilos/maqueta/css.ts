// HUD, título y pantallas de «maqueta»: la identidad es de clínica nocturna. Tipografía del sistema (nada de red), rótulos
// de camilla con esquinas casi rectas, fondos teal-negro, números de la mesa y de los avisos tal cual. NO se cambia el tamaño
// ni el lugar de nada medido por el presupuesto de texto (docs/superpowers/arte/PRESUPUESTO-TEXTO.md): solo color, borde,
// fondo, sombra y forma. El acento cálido del HUD es el del héroe (ámbar); los colores de señal no se tocan.
const B = 'body[data-estilo="maqueta"]';
export const CSS_MAQUETA = `
${B} { background: #02080a; color: #e4f2ee; }
${B} button { background: #0a1f23; border-color: #66c0c64d; border-radius: 3px; }
${B} button:hover { border-color: #66c0c699; }
${B} button.big { background: #d3ece6; color: #03171a; border-color: #d3ece6; letter-spacing: .14em; }
${B} button[aria-pressed=true], ${B} button[aria-selected=true] { background: #f0a830; border-color: #f0a830; color: #1a0f04; }
${B} input[type=range], ${B} input[type=checkbox] { accent-color: #f0a830; }
${B} #corner button { background: #031014cc; }
/* HUD: barras de monitor de clínica */
${B} .bar { background: #031318b3; border-color: #66c0c655; border-radius: 2px; }
${B} .bar > i { background: #d9efe9; }
${B} #eval { background: #07181c; border-color: #66c0c666; border-radius: 2px; }
${B} #evalfill { background: #d9efe9; }
${B} #eval::after { border-top-color: #66c0c699; }
${B} #table { background: #031217cc; border-radius: 2px; box-shadow: inset 0 -1px 0 #66c0c633; }
${B} #table em { color: #d9a07a; }
${B} #read { color: #ff8a80; }
${B} #banner { color: #b9d4d0; }
${B} #toast { background: #021015ef; border-radius: 2px; border-color: #66c0c666; }
${B} #toast[data-tono] { border-color: color-mix(in srgb, var(--tc) 60%, transparent); }
${B} #stamp b { background: #021015e6; border-radius: 2px; }
${B} #stamp span { color: #e4f2ee; }
${B} #notes, ${B} #ticker { background: #031217d9; border-color: #66c0c64d; border-radius: 3px; }
${B} #notehead { color: #b9d4d0; border-bottom-color: #66c0c633; }
${B} .nt .sd.n { color: #8aa3a4; } ${B} .nt.n .tx { color: #a9c3c2; }
/* Pantallas y tarjetas */
${B} .screen { background: #02090bcc; }
${B} .card { background: #05171bee; border-color: #66c0c64d; border-radius: 4px; }
${B} .card h3, ${B} #menu h3, ${B} #cmore summary { color: #f0a830; }
${B} .stats b { color: #f0a830; }
${B} .help, ${B} #title .tag, ${B} .runinfo { color: #b3cfcb; }
${B} .log { background: #02090b; border-color: #66c0c633; }
${B} .cls { background: #061b1fcc; border-radius: 3px; }
${B} .cls[aria-checked=true] { border-color: #f0a830; box-shadow: 0 0 0 1px #f0a83066; }
${B} .pick, ${B} .door { background: #0a1f23; border-radius: 3px; }
${B} .pick[aria-pressed=true] { background: #f0a830; }
${B} #menu .panel { background: #05171b; border-radius: 4px; }
/* Logo: rótulo de clínica, losas y cruces pintadas debajo; el signo de exclamación en carmesí apagado (nunca el ROJO de señal) */
${B} #title { background: linear-gradient(90deg, #02090bf2 0%, #02090bb3 55%, #02090b2e 100%); }
${B} .card h1 { font-family: 'Arial Black', 'Helvetica Neue', Arial, sans-serif; font-weight: 900; letter-spacing: .03em; color: #d9efe9; text-shadow: .014em .014em 0 #0f5560, .028em .028em 0 #0c444d, .042em .042em 0 #09353c, .056em .056em 0 #072a30, .07em .07em 0 #051f24, 0 0 .5em #3fc3cf44; position: relative; }
${B} #title h1::after { content: ''; position: absolute; left: 0; right: 0; bottom: -.06em; height: .09em; max-height: 7px; min-height: 4px; background: conic-gradient(#143a40 25%, #1e5059 0 50%, #143a40 0 75%, #1e5059 0) 0 0 / 12px 12px; opacity: .9; }
${B} #title h1 em, ${B} #dead h1 { color: #b5404f; font-style: normal; }
${B} #dead h1 { text-shadow: 0 .05em 0 #3a0f19, 0 0 .5em #b5404f44; }
${B} #clear.won h2 { color: #f0a830; }
${B} .door.jefe { background: #1c0d12; border-color: #b5404f; } ${B} .door.jefe b { color: #d9606f; }
${B} .analysis { border-left-color: #b5404f; background: #b5404f12; }
`;
