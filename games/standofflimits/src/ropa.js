// El ropero: solo datos, sin dibujo (lo valida el anfitrión y lo corre Node). Todo es apariencia: nada cambia el cuerpo que recibe los tiros ni ningún número.
// `pide` es cuántos cuentos hay que ganar para usarlo; lo demás está abierto desde el principio. Cada id se dibuja en src/libro/ropero.js.
const l = (s) => s.map(([id, nombre, nota, pide = 0]) => ({ id, nombre, nota, pide }));
export const ROPERO = {
  sombrero: { nombre: 'Sombrero', de: l([
    ['propio', 'El de siempre', 'El que ya traía puesto.'], ['vaquero', 'Ala Mordida', 'Doblado a mano. O a patadas.'], ['charro', 'Charro de Gala', 'Bordado por una tía que no perdona.'], ['copa', 'Chistera Embustera', 'Le cabe una mentira entera.'], ['bruja', 'Punta Torcida', 'Apunta siempre al culpable.'], ['bombin', 'Bombín de Notario', 'Da fe de lo que no vio.'], ['hongo', 'Hongo Sospechoso', 'Creció ahí. Nadie pregunta.'], ['minero', 'Casco con Lámpara', 'Para buscar excusas en lo oscuro.'], ['pirata', 'Tricornio Seco', 'De un mar que ya no está.'], ['plumon', 'Pluma Presumida', 'El sombrero es lo de menos.'], ['periodico', 'Noticia de Ayer', 'Titular: «No fui yo».'], ['maceta', 'Cactus en Maceta', 'Se riega con lágrimas ajenas.'], ['res', 'Cráneo de Res', 'Ya no lo ocupaba.', 1], ['gallina', 'Gallina Titular', 'La del pretexto. Exige crédito.', 2], ['tarta', 'Tarta de Quince', 'Con todo y vela.', 3], ['corona', 'Corona del Descaro', 'Para quien siempre tuvo la razón.', 5],
  ]) },
  botas: { nombre: 'Calzado', de: l([
    ['propio', 'Las de siempre', 'Ya agarraron forma.'], ['vaqueras', 'Botas con Estrella', 'Puntiagudas como indirecta.'], ['espuelas', 'Espuelas de Escándalo', 'Se oyen antes que vos.'], ['chanclas', 'Chancla con Calcetín', 'El arma secreta de toda madre.'], ['patines', 'Patines de Salón', 'Frenar es de cobardes.'], ['conejo', 'Pantuflas de Conejo', 'Duelo a las doce, siesta a las doce y cinco.'], ['lluvia', 'Botas de Hule', 'Acá no llueve desde que despegamos.'], ['zuecos', 'Zuecos de Palo', 'Discreción cero.'], ['resortes', 'Resortes', 'Fueron de un colchón.'], ['garras', 'Patas de Zopilote', 'Prestadas, dice.', 1], ['cohetes', 'Botas Cohete', 'Humo sí. Volar, no.', 3],
  ]) },
  arma: { nombre: 'Arma', de: l([
    ['clasica', 'Revólver de Ley', 'El que viene en el cuento.'], ['nacar', 'Cacha de Nácar', 'Para disparar con el meñique parado.'], ['hueso', 'Hueso Tallado', 'No preguntés de quién.'], ['caramelo', 'Caramelo de Feria', 'Pegajosa de verdad.'], ['platano', 'Plátano Maduro', 'Prestado de unos monos con bombas.'], ['cactus', 'Cactus Cargado', 'Duele de los dos lados.'], ['trompeta', 'Trompeta de Mariachi', 'Cada tiro, un gallo.'], ['tetera', 'Tetera Hirviendo', 'La hora del té es ahora.'], ['pez', 'Pescado Fresco', 'Bueno, fresco el martes.'], ['dedo', 'Dedo Índice', 'Pum. Contó como tiro.', 1], ['dragon', 'Boca de Dragón', 'Escupe, pero con estilo.', 2], ['oro', 'Oro de Tontos', 'Brilla más que quien la usa.', 4],
  ]) },
  soga: { nombre: 'Soga', de: l([
    ['canamo', 'Soga de Ley', 'Rasposa y honesta.'], ['liston', 'Listón de Regalo', 'Con cariño y con fuerza.'], ['luces', 'Luces de Diciembre', 'Siempre hay una que no prende.'], ['tripa', 'Ristra de Chorizos', 'Se alquila para asados.'], ['espagueti', 'Espagueti al Dente', 'Si se pega a la pared, ya está.'], ['cadena', 'Cadena de Sheriff', 'Sheriff no incluido.', 1], ['vibora', 'Víbora Mansa', 'Mansa. Dicen.', 2],
  ]) },
  rostro: { nombre: 'Rostro', de: l([
    ['nada', 'A cara limpia', 'Qué valor.'], ['panuelo', 'Pañuelo de Bandido', 'Nadie te va a reconocer. Nadie es él.'], ['bigote', 'Bigotón', 'Llega antes que la nariz.'], ['barba', 'Barba de Profeta', 'Acierta una de cada diez.'], ['monoculo', 'Monóculo', 'Para ver a los demás por debajo.'], ['parche', 'Parche', 'El ojo está bien. Es por el misterio.'], ['lentes', 'Lentes Oscuros', 'Es de noche. No importa.'], ['bufanda', 'Bufanda de la Abuela', 'Pica, pero la tejió con amor.'], ['nariz', 'Nariz de Payaso', 'La verdad, combina.'], ['mascara', 'Máscara de Luchador', 'El pueblo grita tu nombre artístico.', 2],
  ]) },
  espalda: { nombre: 'Espalda', de: l([
    ['nada', 'Nada', 'Ligero de equipaje y de culpa.'], ['capa', 'Capa Dramática', 'Ondea aunque no haya viento.'], ['guitarra', 'Guitarra sin Cuerda', 'Tres acordes, dos prohibidos.'], ['cuerda', 'Llave de Cuerda', 'Cada tanto alguien te da vuelta.'], ['mochila', 'Mochila de Gambusino', 'Sartén incluida.'], ['caparazon', 'Caparazón', 'Lento, pero con casa propia.'], ['ataud', 'Ataúd Portátil', 'Por si acaso.', 1], ['alas', 'Alas de Murciélago', 'Decorativas. Ya preguntaron.', 2], ['banderin', 'Banderines de Feria', 'Vas en desfile y no sabías.', 3],
  ]) },
  tinte: { nombre: 'Tinte', de: l([
    ['propio', 'Colores propios', 'Como salió de la tienda.'], ['luto', 'Luto Riguroso', 'Por tu orgullo, que en paz descanse.'], ['tequila', 'Amanecer', 'Naranja, rosa y arrepentimiento.'], ['menta', 'Menta de Botica', 'Cura el mal gusto.'], ['sangre', 'Colorado', 'No se nota la salsa.'], ['cielo', 'Azul Sin Nubes', 'Raro por acá, con tanta isla.'], ['cempasuchil', 'Cempasúchil', 'Huele a noviembre.'], ['neon', 'Mal Viaje', 'Lo teñiste de noche.', 1], ['dorado', 'Todo de Oro', 'Humildad ante todo.', 4],
  ]) },
};
export const PARTES = Object.keys(ROPERO);
export const pieza = (parte, id) => Object.hasOwn(ROPERO, parte) ? ROPERO[parte].de.find(p => p.id === id) : undefined;
/** Lo que llega de fuera (la red, el guardado) se limpia: solo piezas que existen, y sin lo que ya es de fábrica. */
export function vestido(d) { const r = {}; if (d && typeof d === 'object') for (const k of PARTES) { const v = Object.hasOwn(d, k) ? d[k] : null; if (typeof v === 'string' && pieza(k, v) && v !== ROPERO[k].de[0].id) r[k] = v; } return r; }
/** Un atuendo al azar para los bots: dos a cuatro piezas, para que se note sin volverlos un disfraz. */
export function alAzar(n) { let s = (n * 2654435761 + 97) >>> 0; const R = () => { s = (Math.imul(s ^ s >>> 15, 2246822519) + 3266489917) >>> 0; return (s ^ s >>> 13) >>> 0; }, r = {}, q = [...PARTES]; for (let i = 2 + R() % 3; i > 0; i--) { const k = q.splice(R() % q.length, 1)[0], de = ROPERO[k].de; r[k] = de[1 + R() % (de.length - 1)].id; } return r; }
export const abierto = (p, ganados) => p.pide <= ganados;
export const claveDe = (d) => PARTES.map(k => d?.[k] ?? '').join();
