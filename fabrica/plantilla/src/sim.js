// Reglas de __NOMBRE__. Puro: sin DOM ni Three, así se prueba en Node.
export const SALA = { X: 12, Z: 10 };
export const nueva = () => ({ t: 0, ev: [], p: { x: 6, z: 6, giro: .8, c: 0, corre: false } });
export function paso(s, dt, e) { const p = s.p, l = Math.hypot(e.x || 0, e.z || 0); s.t += dt; p.c += dt; p.corre = l > .15; if (!p.corre) return; const k = 5 * dt / Math.max(1, l); p.giro = Math.atan2(e.x, e.z); p.x = Math.max(.7, Math.min(SALA.X - .4, p.x + e.x * k)); p.z = Math.max(.7, Math.min(SALA.Z - .4, p.z + e.z * k)); }
