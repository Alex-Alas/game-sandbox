// Filtro del ratón. Algunos navegadores sueltan, con el ratón preso, un movimiento suelto enorme que nadie hizo. Un giro rápido de verdad llega en varios eventos seguidos
// hacia el mismo lado, así que un salto sospechoso espera al siguiente: si lo confirma, entran los dos; si no, se bota. Nada se recorta.
const GRANDE = 120, VECES = 4, ESPERA = 300; // ms; ancho a propósito: en un equipo lento los eventos llegan uno por cuadro
export function creaRaton() {
  let media = 0, duda = null;
  const F = { limpia() { media = 0; duda = null; },
    /** Devuelve [x, y] a sumar por este evento. `t` en ms. */
    mueve(x, y, t) {
      const n = Math.hypot(x, y); let sx = 0, sy = 0; if (!n) return [0, 0];
      if (duda) { const d = duda; duda = null; if (t - d.t <= ESPERA && n > d.n * 0.25 && x * d.x + y * d.y > 0.5 * n * d.n) { sx = d.x; sy = d.y; media = d.n; } }
      if (n > GRANDE && n > media * VECES) { duda = { x, y, n, t }; return [sx, sy]; }
      media += (n - media) * 0.35; return [sx + x, sy + y];
    } }; return F;
}
