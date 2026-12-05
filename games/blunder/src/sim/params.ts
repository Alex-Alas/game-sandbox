import type { Run } from './state.ts';

// Valores tuneables de la sim (sin calibrar: se ajustan jugando en AJUSTES y se copian acá con «copiar JSON»).
// Cada fila es [valor, mín, máx, paso, etiqueta]; las filas [v, 0, 1, 1] son casillas.
export type Row = [number, number, number, number, string];

export const RANGES = {
  // El Alfil. Lento a propósito: la pelea viene a él (GDD §3.1, DD-28).
  RUN: [4.5, 2.5, 9, 0.1, 'velocidad (m/s)'], // 4,5: Alex, para llegar a los Brotes (DD-35)
  ACCEL: [32, 10, 120, 1, 'aceleración (m/s²)'],
  HP: [100, 40, 300, 5, 'vida'],
  LOCK_R: [4.2, 1.5, 8, 0.1, 'fijado: alcance (m)'],
  LUNGE_MAX: [1, 0, 3, 0.1, 'golpe: se acerca hasta (m)'],
  ATK_DMG: [10, 1, 40, 1, 'golpe: daño'],
  ATK_POST: [6, 0, 40, 1, 'golpe: postura'],
  ATK_REACH: [1.7, 0.8, 3, 0.1, 'golpe: alcance (m)'],
  AUTO_AIM: [3.5, 0, 6, 0.1, 'zarpazo del Caballo: imán (m)'],
  ROTO_T: [2, 0.5, 5, 0.1, 'roto: dura (s)'],
  TAKE_RANGE: [3.6, 1, 6, 0.1, 'derribo: alcance (m)'],
  GUARD_SLOW: [0.35, 0, 1, 0.05, 'velocidad en guardia (×)'],
  BLOCK_CHIP: [0.25, 0, 1, 0.05, 'bloqueo: daño que pasa (×)'],
  BT_DELAY: [0.1, 0, 0.5, 0.01, 'tiempo lento: guardia sostenida antes de entrar (s)'],
  BT_SCALE: [0.3, 0.1, 1, 0.05, 'tiempo lento: velocidad del mundo (×)'],
  BT_DRAIN: [0.25, 0, 2, 0.05, 'tiempo lento: Calma por segundo real'],
  PARRY_WIN: [0.2, 0.05, 0.5, 0.01, 'parry: ventana al soltar la guardia (s)'],
  PARRY_LAG: [0.35, 0, 1, 0.05, 'parry al aire: espera para volver a la guardia (s)'],
  QTE_T: [0.9, 0.2, 3, 0.05, 'contra: tiempo para elegir (s reales)'],
  QTE_SCALE: [0.1, 0.03, 1, 0.01, 'contra: velocidad del mundo mientras elegís (×)'],
  COUNTER_DMG: [12, 0, 60, 1, 'contra sin elegir: daño'],
  COUNTER_POST: [20, 0, 100, 1, 'contra sin elegir: postura'],
  CLAVADA_DMG: [28, 0, 80, 1, 'CLAVADA: daño'],
  CLAVADA_POST: [50, 0, 150, 1, 'CLAVADA: postura'],
  DESVIO_V: [14, 4, 30, 0.5, 'DESVÍO: velocidad de la pieza (m/s)'],
  DESVIO_R: [7, 2, 14, 0.5, 'DESVÍO: busca otra pieza a (m)'],
  DESVIO_DMG: [24, 0, 80, 1, 'DESVÍO: daño del choque'],
  DESVIO_POST: [30, 0, 100, 1, 'DESVÍO: postura de lo pesado'],
  DIAG_D: [1.2, 0.4, 3, 0.1, 'DIAGONAL: pasa a la pieza por (m)'],
  DIAG_DMG: [14, 0, 60, 1, 'DIAGONAL: daño del corte'],
  DIAG_POST: [26, 0, 100, 1, 'DIAGONAL: postura del corte'],
  DESPEJE_R: [2.7, 1, 5, 0.1, 'DESPEJE: radio (m)'],
  DESPEJE_V: [15, 2, 30, 0.5, 'DESPEJE: empujón (m/s; ÷ masa)'],
  DESPEJE_POST: [12, 0, 60, 1, 'DESPEJE: postura'],
  DESPEJE_CD: [6, 1, 15, 0.5, 'DESPEJE: recarga (s)'],
  JAQUE_N: [5, 1, 10, 1, 'JAQUE: piezas'],
  JAQUE_R: [8, 3, 16, 0.5, 'JAQUE: alcance de cada salto (m)'],
  JAQUE_DMG: [36, 0, 120, 1, 'JAQUE: daño (y las deja ROTAS)'],
  CALMA_START: [0.3, 0, 1, 0.05, 'Calma al empezar la sala'],
  CALMA_PARRY: [0.12, 0, 1, 0.01, 'Calma por parry'],
  CALMA_COUNTER: [0.04, 0, 0.5, 0.01, 'Calma por contra elegida'],
  CALMA_TAKE: [0.1, 0, 1, 0.01, 'Calma por derribo'],
  CALMA_HURT: [0.3, 0, 1, 0.01, 'Calma que se pierde al recibir'],
  CALMA_WHIFF: [0.04, 0, 0.3, 0.01, 'Calma que se pierde por golpe al aire'],
  CALMA_REGEN: [0.025, 0, 0.2, 0.005, 'Calma que vuelve sola por s (sin recibir)'],
  CALMA_REGEN_MAX: [0.3, 0, 1, 0.05, 'Calma que vuelve sola: hasta'],
  HURT_INV: [0.7, 0.2, 2, 0.05, 'invulnerable tras recibir (s)'],
  // El Caballo
  C_RUN: [6.4, 3, 9, 0.1, 'velocidad (m/s)'],
  C_ACCEL: [54, 10, 140, 1, 'aceleración (m/s²)'],
  C_HP: [65, 40, 300, 5, 'vida'], // 65: Alex, más frágil y más motivo para cazar (DD-35)
  HUNGER: [2.4, 0, 8, 0.1, 'Hambre: vida que se consume por s (con piezas en la sala)'],
  FEED: [0.6, 0, 8, 0.1, 'Hambre: vida por zarpazo que pega'],
  FEED_BIG: [3.5, 0, 20, 0.5, 'Hambre: vida por pisotón, lanzamiento o desgarro'],
  Z_DMG: [6, 1, 30, 1, 'zarpazo: daño'],
  Z_POST: [4, 0, 30, 1, 'zarpazo: postura'],
  Z_REACH: [1.5, 0.8, 3, 0.1, 'zarpazo: alcance (m)'],
  JUMP_R: [7, 3, 12, 0.5, 'salto: alcance (m)'],
  JUMP_T: [0.34, 0.15, 0.7, 0.01, 'salto: vuelo (s)'],
  JUMP_CD: [0.55, 0, 2, 0.05, 'salto: recarga (s)'],
  JUMP_LAG: [0.14, 0, 0.6, 0.01, 'salto: aterrizaje (s)'],
  JUMP_DMG: [14, 0, 60, 1, 'salto: daño del pisotón'],
  JUMP_POST: [14, 0, 80, 1, 'salto: postura del pisotón'],
  GRAB_R: [1.5, 0.8, 3, 0.1, 'desgarro: alcance (m)'],
  HOLD_T: [1.2, 0.3, 3, 0.1, 'desgarro: se lanza solo a los (s)'],
  THROW_V: [15, 5, 30, 0.5, 'desgarro: velocidad del lanzamiento (m/s)'],
  THROW_DMG: [24, 0, 80, 1, 'desgarro: daño del choque'],
  FRENZY_GAIN: [0.022, 0, 0.2, 0.002, 'frenesí: carga por golpe'],
  FRENZY_T: [5, 1, 12, 0.5, 'frenesí: dura (s)'],
  // Las piezas
  FOE_HP: [1, 0.3, 3, 0.05, 'vida (×)'],
  FOE_DMG: [1, 0.3, 3, 0.05, 'daño (×)'],
  FOE_SPEED: [1, 0.5, 2, 0.05, 'velocidad (×)'],
  FOE_WIND: [1, 0.5, 2, 0.05, 'aviso (×)'],
  BLOOM_T: [8, 3, 20, 0.5, 'Brote: florece a los (s)'],
  OPEN_T: [1.4, 0.4, 3, 0.1, 'Caparazón: abierto (s)'],
  THORN: [8, 0, 30, 1, 'Erizo: espinas al pegarle de frente'],
  BLINK_CD: [1.6, 0.4, 5, 0.1, 'Fuego Fatuo: entre teletransportes (s)'],
  ANCHOR_R: [4.2, 2, 8, 0.1, 'Ancla: radio del campo (m)'],
  // Nivel 1 (F3): contra la comodidad
  FIRE_T: [8, 2, 20, 0.5, 'Brasero: el fuego dura (s)'],
  FIRE_DPS: [6, 0, 30, 1, 'Brasero: el fuego quema (vida por s)'],
  DRUM_R: [7, 3, 12, 0.5, 'Tambor: alcance del redoble (m)'],
  DRUM_T: [4, 1, 10, 0.5, 'Tambor: el redoble dura (s)'],
  DRUM_K: [1.3, 1, 2, 0.05, 'Tambor: potencia (× velocidad y daño; el aviso ÷)'],
  GRAB_STUN: [0.6, 0, 2, 0.05, 'Carcelero: el agarre MORADO te tiene (s)'],
  // El Contrincante
  BANK: [30, 5, 200, 1, 'reserva de la sala 1'],
  BANK_G: [1.12, 1, 1.5, 0.01, 'reserva × por sala'],
  TABLE: [10, 3, 40, 1, 'mesa de la sala 1'],
  TABLE_G: [1, 0, 5, 0.25, 'mesa + por sala'],
  HP_G: [1.1, 1, 1.4, 0.01, 'vida de las piezas × por sala'],
  REFILL_AT: [0.6, 0.1, 1, 0.05, 'repone con la mesa por debajo de (×)'],
  REFILL_GAP: [1, 0.2, 4, 0.1, 'entre jugadas (s)'],
  MARK_T: [1.2, 0.4, 3, 0.1, 'aviso de aparición (s)'],
  SPAWN_MIN: [5, 2, 10, 0.5, 'aparece a más de (m)'],
  PACE: [0.6, 0.1, 3, 0.05, 'ritmo objetivo (material/s)'],
  FIADO: [0.3, 0, 1, 0.05, 'fiado máximo (× reserva)'],
  // La remontada
  BEHIND_E: [-2, -6, 0, 0.25, 'abajo desde (evaluación)'],
  BEHIND_T: [3, 0, 10, 0.5, 'abajo durante (s)'],
  BLUNDER_P: [0.35, 0, 1, 0.05, 'probabilidad base de blunder'],
  BLUNDER_CD: [25, 5, 90, 1, 'entre blunders (s)'],
  HANG_T: [10, 4, 30, 1, 'pieza colgada: se escapa a los (s)'],
  CROWN_T: [20, 8, 40, 1, 'corona: dura (s)'],
  REWARD_HEAL: [0.2, 0, 1, 0.05, 'cura base del premio (× vida)'],
  REWARD_K: [0.05, 0, 0.2, 0.01, 'cura extra por punto de desventaja'],
  // La run (F3): puertas, premios, élites, contrajuego, enroque y el jefe
  ACT_ROOMS: [6, 2, 12, 1, 'salas por acto (antes del jefe)'],
  REST_HEAL: [0.1, 0, 1, 0.05, 'cura al pasar de sala (× vida)'],
  TABLAS_HEAL: [0.35, 0, 1, 0.05, 'puerta de TABLAS: cura (× vida)'],
  ORO_GOLD: [30, 0, 150, 5, 'puerta de ORO: oro'],
  BUY_COST: [40, 5, 300, 5, 'tablas por oro: precio'],
  BUY_HEAL: [0.25, 0, 1, 0.05, 'tablas por oro: cura (× vida)'],
  TUERCA_K: [1, 0, 3, 0.1, 'Tuercas: efecto (×)'],
  CONTRA_HP: [0.5, 0, 1, 0.05, 'contrajuego: se ofrece con la vida por debajo de (×)'],
  CONTRA_BANK: [1.4, 1, 3, 0.05, 'contrajuego: material (×)'],
  CONTRA_HEAL: [0.5, 0, 1, 0.05, 'contrajuego: cura del premio (× vida)'],
  ELITE_HP: [2.2, 1, 5, 0.1, 'élite: vida (×)'],
  ENROQUE_HP: [0.5, 0.1, 1, 0.05, 'enroque: te salva con (× vida)'],
  BOSS_HP: [1000, 200, 3000, 25, 'jefe: vida'],
  BOSS_POST: [160, 40, 600, 10, 'jefe: postura'],
  BOSS_TAKE: [0.08, 0, 0.3, 0.01, 'jefe: el DERRIBO o el DESGARRO de lo ROTO le saca (× vida)'],
} satisfies Record<string, Row>;

export type Cfg = { [K in keyof typeof RANGES]: number };
export const DEFAULTS = Object.fromEntries(Object.entries(RANGES).map(([k, v]) => [k, v[0]])) as Cfg;
export const cfgOf = (o: Partial<Cfg> = {}): Cfg => ({ ...DEFAULTS, ...o });

// Los valores con las Tuercas y los Gambitos de la run aplicados (GDD §8, DD-37 y DD-38). La sim los calcula en cada
// paso (sim.ts → step); lo que no es un número de RANGES (los tipos de daño, el GOLPE que solo derriba) vive en run.ts.
export function effCfg(c: Cfg, run: Run): Cfg {
  const T = run.tuercas, G = run.gambits;
  if (!G.length && !T.paso && !T.calma && !T.hambre) return c;
  const e = { ...c }, n = (id: string) => (T[id] ?? 0) * c.TUERCA_K;
  e.RUN *= 1 + 0.06 * n('paso'), e.C_RUN *= 1 + 0.06 * n('paso');
  e.CALMA_START = Math.min(1, e.CALMA_START + 0.1 * n('calma')), e.CALMA_REGEN_MAX = Math.min(1, e.CALMA_REGEN_MAX + 0.1 * n('calma'));
  e.HUNGER *= Math.max(0.3, 1 - 0.12 * n('hambre'));
  if (G.includes('correa')) e.JUMP_CD = 0, e.HUNGER *= 2;
  if (G.includes('estampida')) e.FRENZY_T *= 2, e.FEED = 0;
  if (G.includes('fianchetto')) e.BT_SCALE = 1, e.BT_DRAIN = 0;
  if (G.includes('sacrificio')) e.BLUNDER_CD *= 0.5, e.BEHIND_T *= 0.5, e.BEHIND_E = Math.min(0, e.BEHIND_E + 1);
  return e;
}
