// La sala de F1 (La Cripta): un rectángulo de W × H m con cuatro pilares. La sim trabaja en el plano (x, y) en metros
// (x al este, y al sur); el render pone y como la z de Three. Colisión de círculos contra los bordes y los pilares.
export const W = 24, H = 16;
export type Box = { x0: number, y0: number, x1: number, y1: number };
export const PILLARS: Box[] = [
  { x0: 6, y0: 4, x1: 7.6, y1: 5.6 }, { x0: 16.4, y0: 4, x1: 18, y1: 5.6 },
  { x0: 6, y0: 10.4, x1: 7.6, y1: 12 }, { x0: 16.4, y0: 10.4, x1: 18, y1: 12 },
];
export const START: [number, number] = [W / 2, H / 2];

type Body = { x: number, y: number, vx: number, vy: number };

// Saca el círculo de los pilares y lo deja adentro de la sala; anula la velocidad que empuja contra la pared.
// Devuelve true si tocó algo.
export function pushOut(e: Body, r: number): boolean {
  let hit = false;
  if (e.x < r) { e.x = r; if (e.vx < 0) e.vx = 0; hit = true; }
  if (e.x > W - r) { e.x = W - r; if (e.vx > 0) e.vx = 0; hit = true; }
  if (e.y < r) { e.y = r; if (e.vy < 0) e.vy = 0; hit = true; }
  if (e.y > H - r) { e.y = H - r; if (e.vy > 0) e.vy = 0; hit = true; }
  for (const b of PILLARS) {
    const cx = Math.max(b.x0, Math.min(b.x1, e.x)), cy = Math.max(b.y0, Math.min(b.y1, e.y));
    const dx = e.x - cx, dy = e.y - cy, d2 = dx * dx + dy * dy;
    if (d2 >= r * r) continue;
    hit = true;
    if (d2 < 1e-9) { // el centro quedó adentro: sale por el lado más cercano
      const l = e.x - b.x0, rt = b.x1 - e.x, u = e.y - b.y0, dn = b.y1 - e.y, m = Math.min(l, rt, u, dn);
      if (m === l) e.x = b.x0 - r, e.vx = Math.min(e.vx, 0);
      else if (m === rt) e.x = b.x1 + r, e.vx = Math.max(e.vx, 0);
      else if (m === u) e.y = b.y0 - r, e.vy = Math.min(e.vy, 0);
      else e.y = b.y1 + r, e.vy = Math.max(e.vy, 0);
      continue;
    }
    const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
    e.x = cx + nx * r, e.y = cy + ny * r;
    const vn = e.vx * nx + e.vy * ny;
    if (vn < 0) e.vx -= vn * nx, e.vy -= vn * ny;
  }
  return hit;
}

// ¿El segmento a→b pasa libre de pilares? (método de las franjas)
export function segClear(ax: number, ay: number, bx: number, by: number, pad = 0): boolean {
  for (const b of PILLARS) {
    let t0 = 0, t1 = 1;
    const dx = bx - ax, dy = by - ay;
    const slab = (p: number, d: number, lo: number, hi: number) => {
      if (Math.abs(d) < 1e-9) return p >= lo && p <= hi;
      let u = (lo - p) / d, v = (hi - p) / d;
      if (u > v) [u, v] = [v, u];
      t0 = Math.max(t0, u), t1 = Math.min(t1, v);
      return t0 <= t1;
    };
    if (slab(ax, dx, b.x0 - pad, b.x1 + pad) && slab(ay, dy, b.y0 - pad, b.y1 + pad)) return false;
  }
  return true;
}

export const insidePillar = (x: number, y: number, pad = 0) =>
  PILLARS.some(b => x > b.x0 - pad && x < b.x1 + pad && y > b.y0 - pad && y < b.y1 + pad);
export const onFloor = (x: number, y: number, pad = 0.6) => x > pad && x < W - pad && y > pad && y < H - pad && !insidePillar(x, y, pad);

// Puntos candidatos para que aparezcan piezas: grilla cada 1,5 m fuera de los pilares
export const SPAWN_PTS: [number, number][] = [];
for (let x = 1.25; x < W - 1; x += 1.5) for (let y = 1.25; y < H - 1; y += 1.5) if (onFloor(x, y, 0.9)) SPAWN_PTS.push([x, y]);
