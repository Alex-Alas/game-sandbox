// Cuánto se puede alejar la cámara sin meterse en una pared. Puro: lo corre Node en las pruebas.

/** Distancia libre exacta desde `p` hacia (bx, by, bz), hasta `d`. `lim` es el borde del lugar [x, z] o null si está abierto. */
export function libre(cajas, lim, p, bx, by, bz, d) {
  let m = d;
  for (const c of cajas) {
    let a = 0.6, b = m;
    for (const [o, v, lo, hi] of [[p.x, bx, c.x - c.w - 0.25, c.x + c.w + 0.25], [p.y, by, c.b - 0.1, c.t + 0.25], [p.z, bz, c.z - c.d - 0.25, c.z + c.d + 0.25]]) {
      if (Math.abs(v) < 1e-6) { if (o <= lo || o >= hi) { a = 1; b = 0; break; } continue; }
      const t0 = (lo - o) / v, t1 = (hi - o) / v; a = Math.max(a, Math.min(t0, t1)); b = Math.min(b, Math.max(t0, t1)); if (a >= b) break;
    }
    if (a < b) m = a;
  }
  if (lim) for (const [o, v, l] of [[p.x, bx, lim[0]], [p.z, bz, lim[1]]]) if (Math.abs(v) > 1e-6) m = Math.min(m, Math.max(0.6, (Math.sign(v) * l - o) / v));
  return m >= d ? d : Math.max(0.5, m - 0.2);
}
const ABRE = 0.52, PASO = 0.04;
/** Lo mismo, pero mirando también a los lados: la cámara empieza a acercarse antes de que la esquina llegue, y al girar nunca salta. `punto(yaw)` da el origen. */
export function holgura(cajas, lim, punto, yaw, el, d) {
  const ce = Math.cos(el), se = Math.sin(el); let m = d;
  for (let i = -13; i <= 13; i++) { const y = yaw + i * PASO, l = libre(cajas, lim, punto(y), Math.sin(y) * ce, se, Math.cos(y) * ce, d); m = Math.min(m, l + (d - l) * Math.abs(i) * PASO / ABRE); }
  return m;
}
