// Ajustes de la interfaz (no cambian la sim): la partida anotada, los controles y la vista. Se guardan en blunder.ui.
// Las filas [v, 0, 1, 1] son casillas. Las opciones de texto (visibilidad y lugar de la partida anotada) van en S.
import type { Row } from './menu.ts';

export const UI_RANGES = {
  // La partida anotada (pedido del usuario: plegable y con su disposición y visibilidad configurables; 4 líneas, 70 % y
  // 60 % son los que eligió Alex jugando en el teléfono, 2026-12-04)
  NOTE_LINES: [4, 1, 14, 1, 'líneas a la vista'],
  NOTE_SIZE: [70, 70, 160, 5, 'tamaño del texto %'],
  NOTE_WIDTH: [60, 60, 160, 5, 'ancho %'],
  NOTE_OPACITY: [0.85, 0.2, 1, 0.05, 'opacidad'],
  NOTE_BLACK: [1, 0, 1, 1, 'mostrar las jugadas del Contrincante'],
  NOTE_FOLD: [0, 0, 1, 1, 'plegada al empezar cada sala'],
  // Controles táctiles
  STICK_SIZE: [100, 60, 160, 5, 'joystick %'],
  BTN_SIZE: [100, 60, 160, 5, 'botones %'],
  STICK_DEAD: [0.2, 0, 0.6, 0.01, 'zona muerta del joystick'],
  LEFTY: [0, 0, 1, 1, 'zurdo (joystick a la derecha)'],
  FS_AUTO: [1, 0, 1, 1, 'pantalla completa al jugar'],
  // Vista
  CAM_H: [12, 8, 20, 0.5, 'alto de la vista (m)'],
  CAM_ELEV: [52, 30, 75, 1, 'elevación de la cámara (°)'],
  SHADOWS: [1, 0, 1, 1, 'sombras'],
  SHAKE: [1, 0, 1, 1, 'sacudones'],
  SLOWMO: [1, 0, 1, 1, 'cámara lenta en parry, esquiva perfecta y derribo'],
  DMG_NUMS: [1, 0, 1, 1, 'números de daño'],
  BARS: [1, 0, 1, 1, 'barras de vida y postura de las piezas'],
  SOUND: [1, 0, 1, 1, 'sonido'],
} satisfies Record<string, Row>;
export type UiCfg = { [K in keyof typeof UI_RANGES]: number };
export const UI_DEFAULTS = Object.fromEntries(Object.entries(UI_RANGES).map(([k, v]) => [k, v[0]])) as UiCfg;

export const NOTE_SHOW = [
  { id: 'siempre', label: 'SIEMPRE', hint: 'El panel queda a la vista mientras jugás (tocá su título para plegarlo y desplegarlo).' },
  { id: 'ultima', label: 'SOLO LA ÚLTIMA', hint: 'Cada jugada nueva aparece unos segundos en una línea y se va.' },
  { id: 'entre', label: 'ENTRE SALAS', hint: 'Nada mientras jugás: la partida entera se lee al terminar la sala y al morir.' },
  { id: 'oculta', label: 'OCULTA', hint: 'Nunca (el análisis al morir sigue mostrando tu peor jugada).' },
] as const;
export const NOTE_POS = [
  { id: 'der', label: 'DERECHA', hint: 'Arriba a la derecha, debajo de los botones.' },
  { id: 'izq', label: 'IZQUIERDA', hint: 'Arriba a la izquierda, debajo de la vida.' },
  { id: 'arriba', label: 'ARRIBA AL CENTRO', hint: 'Una franja arriba al centro (crece hacia abajo).' },
] as const;
export type NoteShow = typeof NOTE_SHOW[number]['id'];
export type NotePos = typeof NOTE_POS[number]['id'];

export const ui: UiCfg = { ...UI_DEFAULTS };
if (matchMedia('(pointer: fine)').matches && !matchMedia('(pointer: coarse)').matches) ui.FS_AUTO = 0;
export const S = { notes: 'siempre' as NoteShow, pos: 'der' as NotePos, folded: false };

const KEY = 'blunder.ui';
try {
  const o = JSON.parse(localStorage.getItem(KEY) ?? '{}') as { ui?: Partial<UiCfg>, notes?: string, pos?: string, folded?: boolean };
  for (const k of Object.keys(UI_RANGES) as (keyof UiCfg)[]) if (typeof o.ui?.[k] === 'number') ui[k] = o.ui[k]!;
  if (NOTE_SHOW.some(x => x.id === o.notes)) S.notes = o.notes as NoteShow;
  if (NOTE_POS.some(x => x.id === o.pos)) S.pos = o.pos as NotePos;
  if (typeof o.folded === 'boolean') S.folded = o.folded;
} catch { /* sin almacenamiento o datos rotos */ }
export function saveUi() { try { localStorage.setItem(KEY, JSON.stringify({ ui, ...S })); } catch { /* */ } }
