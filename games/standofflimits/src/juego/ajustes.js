// Todo lo que se puede acomodar, como datos: de acá salen la calibración, el menú de ajustes y lo que se guarda.
const LL = 'standofflimits.ajustes', mm = (q) => globalThis.matchMedia?.(q).matches ?? false;
import { vestido } from '../ropa.js';
export const TACTIL = mm('(pointer:coarse)') && !mm('(any-pointer:fine)') || new URLSearchParams(globalThis.location?.search ?? '').has('tactil');
export const ACCIONES = { adelante: 'Adelante', atras: 'Atrás', izquierda: 'Izquierda', derecha: 'Derecha', dispara: 'Disparar', laza: 'Lazar', niega: '¡Mentira!', salta: 'Saltar', rueda: 'Rodar', usa: 'Usar', frase: 'Decir algo', nota: 'Dejar nota', ojos: 'Primera o tercera persona', pausa: 'Menú' };
export const TECLAS = { adelante: ['KeyW', 'ArrowUp'], atras: ['KeyS', 'ArrowDown'], izquierda: ['KeyA', 'ArrowLeft'], derecha: ['KeyD', 'ArrowRight'], dispara: ['Mouse0'], laza: ['KeyE', 'Mouse2'], niega: ['KeyQ'], salta: ['Space'], rueda: ['ShiftLeft', 'KeyC'], usa: ['KeyF'], frase: ['KeyT'], nota: ['KeyN'], ojos: ['KeyV'], pausa: ['Escape', 'KeyP'] };
export const BOTONES = { dispara: [7], laza: [6], niega: [2, 4], salta: [0], rueda: [1, 5], usa: [3], frase: [12], nota: [8], ojos: [13], pausa: [9] };
export const FABRICA = {
  hecho: false, aprendio: false, nombre: '', cuentero: 'chepito', calidad: 'auto', fps: 60, vista: TACTIL ? 'lejos' : 'media', fov: 68, sens: 1, sensMando: 1, sensTactil: 1, vertical: 0.8, invertir: false, zurdo: false, ayuda: TACTIL ? 'media' : 'suave', fuego: 'mantener',
  calma: mm('(prefers-reduced-motion:reduce)'), sacudon: 1, destellos: true, paleta: 'clasica', formas: true, letra: 1, simple: false, contraste: mm('(prefers-contrast:more)'), subtitulos: true, oido: false, botones: 1, opaco: 0.8, musica: 0.45, efectos: 0.8, vibra: true, teclas: TECLAS, mando: BOTONES, famosos: [], ganados: 0, ropa: {},
};
const limpio = (x) => JSON.parse(JSON.stringify(x));
export function carga() { let g = {}; try { g = JSON.parse(localStorage.getItem(LL)) ?? {}; } catch { /* sin memoria */ } const a = limpio(FABRICA); for (const k in a) if (typeof g[k] === typeof a[k] && !Array.isArray(a[k]) === !Array.isArray(g[k])) a[k] = g[k]; if ([0, 1, 2].includes(g.calidad)) a.calidad = g.calidad; a.ropa = vestido(a.ropa); a.teclas = { ...limpio(TECLAS), ...a.teclas }; a.mando = { ...limpio(BOTONES), ...a.mando }; return a; }
export function guarda(a) { try { localStorage.setItem(LL, JSON.stringify(a)); } catch { /* sin memoria */ } }

const si = (k, t, n) => ({ k, t, n, tipo: 'si' }), num = (k, t, a, b, p, f = (v) => v.toFixed(2).replace('.', ','), n) => ({ k, t, tipo: 'num', a, b, p, f, n }), uno = (k, t, ops, n) => ({ k, t, tipo: 'uno', ops, n }), pct = (v) => Math.round(v * 100) + ' %';
/** cuando: 'tactil' | 'compu' limita a un tipo de equipo. */
export const GRUPOS = [
  { id: 'pantalla', nombre: 'Pantalla', guia: 'Lo primero es que corra parejo.', de: [
    uno('calidad', 'Dibujo', [['auto', 'Que elija solo'], [0, 'Boceto'], [1, 'Libro'], [2, 'Lujo']], 'Boceto va en casi cualquier teléfono. Lujo agrega resplandor y sombras más finas.'), uno('fps', 'Fluidez', [[30, '30, cuida batería'], [60, '60']]),
    num('letra', 'Tamaño de letra', 0.9, 1.5, 0.1, pct), num('fov', 'Campo de visión en el pueblo', 55, 90, 1, v => `${v}°`) ] },
  { id: 'mirada', nombre: 'Mirada', guia: 'Apuntale a los tres faroles rosados y ajustá hasta que no tengás que pensarlo.', de: [
    uno('vista', 'Cámara en el pueblo', [['primera', 'Primera persona'], ['cerca', 'Al hombro'], ['media', 'Normal'], ['lejos', 'Lejos'], ['maqueta', 'Desde arriba']], 'En las partidas la cámara y el campo de visión los pone cada lugar, iguales para todos.'),
    { ...num('sens', 'Velocidad con ratón', 0.2, 3, 0.05), cuando: 'compu' }, { ...num('sensTactil', 'Velocidad con el dedo', 0.3, 3, 0.05), cuando: 'tactil' }, num('sensMando', 'Velocidad con mando', 0.3, 3, 0.05), num('vertical', 'Vertical respecto a horizontal', 0.3, 1.5, 0.05), si('invertir', 'Invertir arriba y abajo'), si('zurdo', 'Zurdo', 'Cambia de lado los botones y la mano del revólver.') ] },
  { id: 'mandos', nombre: 'Mandos', guia: 'Son cuatro verbos en todo el juego. Acomodalos como te quede la mano.', de: [
    uno('ayuda', 'Ayuda para apuntar', [['no', 'Ninguna'], ['suave', 'Un poquito'], ['media', 'Bastante'], ['fuerte', 'Que apunte sola']]), uno('fuego', 'Disparo', [['mantener', 'Mientras aprieto'], ['alternar', 'Un toque prende, otro apaga'], ['solo', 'Dispara solo al ver a alguien']]),
    { ...num('botones', 'Tamaño de los botones', 0.7, 1.6, 0.1, pct), cuando: 'tactil' }, { ...num('opaco', 'Qué tanto se ven los botones', 0.3, 1, 0.1, pct), cuando: 'tactil' }, { ...si('vibra', 'Vibrar'), cuando: 'tactil' }, { tipo: 'teclas', cuando: 'compu' } ] },
  { id: 'comodidad', nombre: 'Comodidad', guia: 'Para que nadie se quede fuera ni se maree.', de: [
    uno('paleta', 'Colores de los bandos', [['clasica', 'Coral y turquesa'], ['daltonica', 'Naranja y azul'], ['contraste', 'Amarillo y celeste']], 'Naranja y azul se distinguen con cualquier tipo de daltonismo.'), si('formas', 'Marcar bandos también con figuras'), si('calma', 'Menos movimiento', 'Quita sacudones y animaciones de menú.'), num('sacudon', 'Sacudón de cámara', 0, 1, 0.1, pct), si('destellos', 'Destellos al golpear'),
    si('subtitulos', 'Escribir lo que dice Don Nadie'), si('oido', 'Escribir los sonidos y de dónde vienen'), si('contraste', 'Más contraste en pantalla'), si('simple', 'Letra sencilla en los títulos') ] },
  { id: 'sonido', nombre: 'Sonido', guia: 'Nada del juego depende de oírlo.', de: [num('musica', 'Música', 0, 1, 0.05, pct), num('efectos', 'Efectos', 0, 1, 0.05, pct)] },
];
const N = { Mouse0: 'Clic', Mouse1: 'Clic del medio', Mouse2: 'Clic derecho', Space: 'Espacio', ShiftLeft: 'Shift', ShiftRight: 'Shift der.', ControlLeft: 'Ctrl', Escape: 'Esc', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Enter: 'Enter', Tab: 'Tab', AltLeft: 'Alt', CapsLock: 'Bloq Mayús' };
export const tecla = (c) => N[c] ?? c?.replace(/^(Key|Digit|Numpad)/, '') ?? '—';
export const boton = (n) => ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Select', 'Start', 'L3', 'R3', '✚ arriba', '✚ abajo', '✚ izq.', '✚ der.'][n] ?? n;
