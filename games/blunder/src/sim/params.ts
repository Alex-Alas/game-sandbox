// Valores tuneables de la sim (sin calibrar: se ajustan jugando en AJUSTES y se copian acá con «copiar JSON»).
// Cada fila es [valor, mín, máx, paso, etiqueta]; las filas [v, 0, 1, 1] son casillas.
export type Row = [number, number, number, number, string];

export const RANGES = {
  // El Alfil
  RUN: [5.6, 3, 9, 0.1, 'velocidad (m/s)'],
  ACCEL: [45, 10, 120, 1, 'aceleración (m/s²)'],
  HP: [100, 40, 300, 5, 'vida'],
  GUARD_SLOW: [0.4, 0, 1, 0.05, 'velocidad en guardia (×)'],
  PARRY_PERFECT: [0.15, 0.05, 0.4, 0.01, 'parry perfecto (s)'],
  PARRY_LAG: [0.3, 0, 1, 0.05, 'guardia soltada sin parar nada: espera (s)'],
  BLOCK_CHIP: [0.25, 0, 1, 0.05, 'bloqueo: daño que pasa (×)'],
  COUNTER_DMG: [24, 5, 80, 1, 'contra: daño'],
  COUNTER_POST: [36, 5, 100, 1, 'contra: postura'],
  DODGE_D: [3, 1, 6, 0.1, 'paso: distancia (m)'],
  DODGE_T: [0.2, 0.1, 0.5, 0.01, 'paso: duración (s)'],
  DODGE_INV: [0.18, 0, 0.4, 0.01, 'paso: invulnerable (s)'],
  DODGE_CD: [0.45, 0, 1.5, 0.05, 'paso: recarga (s)'],
  DODGE_PERFECT: [0.12, 0, 0.3, 0.01, 'esquiva perfecta (s)'],
  ATK_DMG: [10, 1, 40, 1, 'golpe: daño'],
  ATK_POST: [6, 0, 40, 1, 'golpe: postura'],
  ATK_REACH: [1.7, 0.8, 3, 0.1, 'golpe: alcance (m)'],
  AUTO_AIM: [3.5, 0, 6, 0.1, 'golpe: imán (m)'],
  ROTO_T: [2, 0.5, 5, 0.1, 'roto: dura (s)'],
  TAKE_RANGE: [3.2, 1, 6, 0.1, 'derribo: alcance (m)'],
  CALMA_PARRY: [0.34, 0, 1, 0.01, 'Calma por parry perfecto'],
  CALMA_DODGE: [0.25, 0, 1, 0.01, 'Calma por esquiva perfecta'],
  CALMA_TAKE: [0.15, 0, 1, 0.01, 'Calma por derribo'],
  CALMA_HURT: [0.4, 0, 1, 0.01, 'Calma que se pierde al recibir'],
  CALMA_WHIFF: [0.04, 0, 0.3, 0.01, 'Calma que se pierde por golpe al aire'],
  FREE_TAKES: [3, 1, 6, 1, 'derribos libres con la Calma llena'],
  HURT_INV: [0.7, 0.2, 2, 0.05, 'invulnerable tras recibir (s)'],
  REST_HEAL: [0.25, 0, 1, 0.05, 'cura entre salas (× vida; provisorio hasta F3)'],
  // Las piezas
  FOE_HP: [1, 0.3, 3, 0.05, 'vida (×)'],
  FOE_DMG: [1, 0.3, 3, 0.05, 'daño (×)'],
  FOE_SPEED: [1, 0.5, 2, 0.05, 'velocidad (×)'],
  FOE_WIND: [1, 0.5, 2, 0.05, 'aviso (×)'],
  BLOOM_T: [8, 3, 20, 0.5, 'Brote: florece a los (s)'],
  OPEN_T: [1.4, 0.4, 3, 0.1, 'Caparazón: abierto (s)'],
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
} satisfies Record<string, Row>;

export type Cfg = { [K in keyof typeof RANGES]: number };
export const DEFAULTS = Object.fromEntries(Object.entries(RANGES).map(([k, v]) => [k, v[0]])) as Cfg;
export const cfgOf = (o: Partial<Cfg> = {}): Cfg => ({ ...DEFAULTS, ...o });
