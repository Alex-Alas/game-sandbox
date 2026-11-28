// GIROSCOPIO · ¡CENTRA!: inclinar el teléfono para llevar la bolita al centro y dejarla ahí.
// Sin giroscopio (compu, o el sandbox del artifact) se arrastra con el dedo. Un viento suave la empuja todo el tiempo.
import { tilt, hasTilt } from '../sensors.js';
import { drag, toLocal, center } from './util.js';

const C = 2 * Math.PI * 16, HOLD = .85, RMAX = .74;

export default {
  id: 'giroscopio', name: 'GIROSCOPIO', verb: '¡CENTRA!', dur: 5.2,
  build(pb) {
    const a = Math.random() * 6.283;
    pb.innerHTML = `<div class="mg"><div class="lvl"><svg viewBox="-50 -50 100 100" aria-hidden="true"><circle class="lh" r="16" style="stroke-dasharray:0 ${C}"/></svg><i class="lt"></i><i class="lb" style="transform:translate(${Math.cos(a) * 30}%, ${Math.sin(a) * 30}%)"></i><div class="lhint">INCLINA</div></div></div>`;
  },
  start(pb, ctx) {
    this.build(pb);
    const lvl = pb.querySelector('.lvl'), bub = lvl.querySelector('.lb'), hl = lvl.querySelector('.lh'), hint = lvl.querySelector('.lhint');
    const a0 = Math.random() * 6.283;
    let x = Math.cos(a0) * .62, y = Math.sin(a0) * .62, vx = 0, vy = 0, hold = 0, won = false, base = null, finger = null;
    let wind = Math.random() * 6.283, gust = 0, wallT = 0;
    const off = drag(lvl, {
      down(e) { finger = e; },
      move(e) { finger = e; },
      up() { finger = null; },
    });
    hint.textContent = hasTilt() ? 'INCLINA' : 'ARRASTRA';
    return {
      update(dt) {
        if (won) return;
        let ax = 0, ay = 0;
        if (hasTilt()) {
          if (!base) base = { x: tilt.x, y: tilt.y };
          ax = (tilt.x - base.x) * .34; ay = (tilt.y - base.y) * .34;
          if (hint.textContent !== 'INCLINA') hint.textContent = 'INCLINA';
        }
        if (finger) { // el dedo tira de la bolita como un resorte
          const R = lvl.offsetWidth / 2, [lx, ly] = toLocal(lvl, finger.clientX, finger.clientY);
          ax += ((lx - R) / R - x) * 22 - vx * 3; ay += ((ly - R) / R - y) * 22 - vy * 3;
        }
        wind += dt * .9; gust += dt;
        const wf = .55 + Math.sin(gust * 2.3) * .25;
        ax += Math.cos(wind) * wf; ay += Math.sin(wind) * wf;
        vx += ax * dt; vy += ay * dt;
        vx *= 1 - 1.6 * dt; vy *= 1 - 1.6 * dt;
        x += vx * dt; y += vy * dt;
        const d = Math.hypot(x, y);
        if (d > RMAX) { // choca con el borde: rebota un poco
          const nx = x / d, ny = y / d, vn = vx * nx + vy * ny;
          x = nx * RMAX; y = ny * RMAX;
          if (vn > 0) { vx -= vn * nx * 1.45; vy -= vn * ny * 1.45; if (vn > .4 && wallT <= 0) { ctx.S.detent(.6); ctx.haptic(6); wallT = .15; } }
        }
        wallT -= dt;
        bub.style.transform = `translate(${x / .24 * 50}%, ${y / .24 * 50}%)`;
        const inside = Math.hypot(x, y) < .2;
        hold = inside ? hold + dt : Math.max(0, hold - dt * 1.5);
        hl.style.strokeDasharray = `${C * Math.min(1, hold / HOLD)} ${C}`;
        if (hold >= HOLD) { won = true; const c = center(bub); ctx.win(c.x, c.y); }
      },
      stop: off,
    };
  },
};
