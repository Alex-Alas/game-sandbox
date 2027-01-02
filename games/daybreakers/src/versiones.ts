// El historial de actualizaciones: la primera es la de ahora, y sus primeras líneas son el panel del título. Al publicar algo nuevo se agrega arriba y se sube NOVEDADES (progreso.ts).
export interface Version { n: string; nombre: string; fecha: string; /** Icono y qué cambió. */ cambios: [string, string][] }
export const VERSIONES: Version[] = [
  { n: '1.13', nombre: 'SCENE STEALER', fecha: '1 de enero de 2027', cambios: [
    ['tajo', 'Los cinco definitivos se ven en tercera persona, con su propia escena'],
    ['salva', 'FIREBRAND sale volando detrás de sus cohetes, y rebota al chocar'],
    ['misa', 'WICKED marca en el piso hasta dónde llega, antes de usarlo y mientras dura'],
    ['gancho', 'En grupo, un cuadro de cómic avisa cuando otra persona usa el suyo, sin frenar la partida'],
    ['sello', 'En grupo, los enemigos marcados por un definitivo quedan casi quietos, y solo ese definitivo los lastima'] ] },
  { n: '1.12', nombre: 'GROUP PROJECT', fecha: '31 de diciembre de 2026', cambios: [
    ['senal', 'Se sube en grupo, de dos a cuatro personas, con un código de cuatro letras'],
    ['castillo', 'La sala de espera es el laboratorio: se juega mientras llega el resto y se sale por la puerta del fondo'],
    ['reloj', 'En grupo, cada quien tiene su propio reloj, y las bajas le dan tiempo a todo el grupo'],
    ['altar', 'Quien se queda sin tiempo cae al piso, y se levanta si alguien se queda al lado'],
    ['nivel', 'En grupo sale una sola mejora, al azar, y nadie espera a que otra persona elija'] ] },
  { n: '1.11', nombre: 'HIGH ROLLER', fecha: '31 de diciembre de 2026', cambios: [
    ['nivel', 'La tragamonedas, con luces de verdad: foquitos, reflectores, rayos y cuadros de impacto'],
    ['velocidad', 'Las mejoras pesan mucho menos, y elegir una ya no baja la resolución del juego'] ] },
  { n: '1.10', nombre: 'JACKPOT', fecha: '31 de diciembre de 2026', cambios: [
    ['nivel', 'Las mejoras salen de una tragamonedas: palanca, tres rodillos y premio'],
    ['senal', 'Cuanto más rara es la carta, más se hace esperar, y más fuerte suena al salir'] ] },
  { n: '1.9', nombre: 'HIGH RISE', fecha: '30 de diciembre de 2026', cambios: [
    ['corona', 'Cada jefe se pelea en una sola torre de tres pisos: cuando se escapa, se abre la compuerta y hay que treparla'],
    ['pluma', 'HARDLINE, rehecho: sellos que romper, ocho ataques y una tinta que se come el piso'],
    ['grabado', 'En MOTÍN y REVUELTA los enemigos traen lacre. Se rompe con grabados, que se ganan peleando limpio'],
    ['nivel', 'Las mejoras llegan menos seguido, y menos todavía en las dificultades altas'],
    ['reimpresion', 'SIN FIN: cada dos jefes se puede volver a empezar a cambio de atributos para siempre'],
    ['contragolpe', 'Veintiuna mejoras nuevas que juntan lo que cada personaje ya sabe hacer'],
    ['gancho', 'De a dos, el cuerpo entero cuenta lo que hace la otra persona'],
    ['altar', 'Cuatro trepadas largas se suman a las salas comunes, y los ocho jefes salen en SIN FIN antes de repetir'],
    ['libro', 'Los cómics caen sobre la mesa y golpean de verdad, y la pila muestra los últimos tres'],
    ['velocidad', 'La segunda mitad de la partida va fluida: las salas que quedaron atrás ya no ocupan lugar'],
    ['ojo', 'BORRADOR pasa a estar marcado como experimental'] ] },
  { n: '1.8', nombre: 'FIRST ISSUE', fecha: '30 de diciembre de 2026', cambios: [
    ['libro', 'Cada personaje tiene su cómic, con tapa ilustrada y páginas animadas'], ['escopeta', 'La escopeta pega más fuerte y muestra cuándo recarga'], ['riel', 'Barras y bordes más fáciles de agarrar, sin perder velocidad'], ['nivel', 'Las cartas de mejora se mueven por capas con el cursor'], ['mapa', 'El tutorial muestra la salida y explica cómo se ganan las mejoras'] ] },
  { n: '1.7', nombre: 'ON THE RUN', fecha: '30 de diciembre de 2026', cambios: [
    ['corona', 'Los jefes se escapan al perder un tercio de su vida'], ['e-semaforo', 'Cuatro enemigos que estorban: manchan la vista, cruzan los controles, traban habilidades y mienten golpes'], ['parry', 'Cebos y amagues: devolver todo sin mirar sale caro'], ['puntera', 'Pisotón con la dropkick cargada: la caída sale disparada para el otro lado'], ['ojo', 'Laboratorio para probar todo y manual de técnicas'], ['mapa', 'Una flecha marca la salida'] ] },
  { n: '1.6', nombre: 'CABINET MEETING', fecha: '29 de diciembre de 2026', cambios: [
    ['corona', 'Cuatro jefes nuevos: TYPECAST, HOT AIR, ANCHORMAN y OVERRULED'], ['k-cazador', 'Los cinco personajes, rehechos de cuerpo entero'], ['castillo', 'Todo lo que se ve, choca'], ['casa', 'Versión de escritorio'] ] },
  { n: '1.5', nombre: 'MADE TO MEASURE', fecha: '28 de diciembre de 2026', cambios: [
    ['ajustes', 'Calibración del ratón antes de jugar'], ['libro', 'Tutorial de bienvenida jugable'], ['katana', 'Armas nuevas para los cinco personajes'], ['velocidad', 'Cruzar un portal ya no traba'] ] },
  { n: '1.4', nombre: 'PUNK ZINE', fecha: '28 de diciembre de 2026', cambios: [
    ['senal', 'La historia de HARDLINE, la resistencia y BACKTALK'], ['preso', 'Jaulas, levantamientos y un tirano por reino'], ['floritura', 'Interfaz e iconos de cómic'], ['c-fundido', 'Útiles prestados: uno por reino'] ] },
  { n: '1.3', nombre: 'WORLDS APART', fecha: '28 de diciembre de 2026', cambios: [
    ['mapa', 'Cada sala es un reino, con sus reglas y su estilo de dibujo'], ['e-seta', 'Ocho enemigos de otros reinos'], ['gancho', 'Partidas de a dos con un código de cuatro letras'] ] },
  { n: '1.2', nombre: 'BETTER HALF', fecha: '25 de diciembre de 2026', cambios: [
    ['gancho', 'Modo de a dos'], ['nivel', 'Regalos al empezar y mejoras con nombre propio'], ['sello', 'Salas selladas con pruebas de movimiento'], ['jefe', 'Capos, un ratero y un gato dormido'] ] },
  { n: '1.1', nombre: 'ROOM SERVICE', fecha: '24 de diciembre de 2026', cambios: [['castillo', 'Cincuenta salas nuevas'], ['corona', 'Los cuatro primeros jefes']] },
];
