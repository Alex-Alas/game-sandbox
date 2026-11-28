// GIROSCOPIO · ¡CENTRA!: inclinar el teléfono para llevar la bolita al centro y dejarla ahí.
// Sin giroscopio (compu, o el sandbox del artifact) se arrastra con el dedo. Un viento suave la empuja todo el tiempo.
// En multitarea es otro reto, ¡EMBOCA!: la bolita sale del centro y hay que meterla en el hoyo del borde que marca la
// flecha. Basta inclinar hacia ese lado (sin viento ni sostenerla quieta): un gesto corto mientras los dedos juegan
// otro panel. Centrarla y sostenerla con el viento pedía toda la atención y en multitarea era casi imposible.
import { tilt, hasTilt } from '../sensors.js';
import { drag, toLocal, center, reaction } from './util.js';

const C = 2 * Math.PI * 16, HOLD = .85, RMAX = .74;

export default {
  id: 'giroscopio', name: 'GIROSCOPIO', verb: '¡CENTRA!', verbMulti: '¡EMBOCA!', dur: 5.2,
  build(pb) {
    const a = Math.random() * 6.283;
    pb.innerHTML = `<div class="mg"><div class="lvl"><svg viewBox="-50 -50 100 100" aria-hidden="true"><circle class="lh" r="16" style="stroke-dasharray:0 ${C}"/></svg><i class="lt"></i><i class="lb" style="transform:translate(${(Math.cos(a) * 150).toFixed(0)}%, ${(Math.sin(a) * 150).toFixed(0)}%)"></i><div class="lhint">INCLINA</div></div></div>`;
  },
  start(pb, ctx) {
    this.build(pb);
    if (ctx.multi) return pocket(pb, ctx);
    const lvl = pb.querySelector('.lvl'), bub = lvl.querySelector('.lb'), hl = lvl.querySelector('.lh'), hint = lvl.querySelector('.lhint');
    const a0 = Math.random() * 6.283;
    let x = Math.cos(a0) * .62, y = Math.sin(a0) * .62, vx = 0, vy = 0, hold = 0, shown = -1, won = false, base = null, finger = null, botOn = false;
    let wind = Math.random() * 6.283, gust = 0, wallT = 0;
    const off = drag(lvl, { down(e) { finger = e; }, move(e) { finger = e; }, up() { finger = null; } });
    hint.textContent = hasTilt() ? 'INCLINA' : 'ARRASTRA';
    let bt = reaction();
    return {
      update(dt) {
        if (won) return;
        let ax = 0, ay = 0;
        if (hasTilt() && !botOn) {
          // la referencia es cómo lo sostienes al empezar; si giras la pantalla, se vuelve a tomar
          if (!base || base.ang !== tilt.ang) base = { x: tilt.x, y: tilt.y, ang: tilt.ang };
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
        bub.style.transform = `translate(${(x / .22 * 50).toFixed(1)}%, ${(y / .22 * 50).toFixed(1)}%)`;
        hold = Math.hypot(x, y) < .2 ? hold + dt : Math.max(0, hold - dt * 1.5);
        const h = Math.round(Math.min(1, hold / HOLD) * 50);
        if (h !== shown) { shown = h; hl.style.strokeDasharray = `${(C * h / 50).toFixed(2)} ${C}`; }
        if (hold >= HOLD) { won = true; const c = center(bub); ctx.win(c.x, c.y); }
      },
      auto(dt, f) {
        if ((bt += dt) < 0 || won) { const c = center(bub); f.at(c.x, c.y); return; }
        botOn = true;
        const c = center(lvl), b = center(bub);
        // el dedo arrastra la bolita hacia el centro
        const fx = b.x + (c.x - b.x) * Math.min(1, bt * 3), fy = b.y + (c.y - b.y) * Math.min(1, bt * 3);
        f.at(fx, fy); f.press(true);
        finger = { clientX: fx, clientY: fy };
      },
      stop: off,
    };
  },
};

// ── ¡EMBOCA! (multitarea) ──
const PR = .56, CATCH = .2; // distancia del hoyo al centro y radio de captura (en radios del nivel)
function pocket(pb, ctx) {
  const lvl = pb.querySelector('.lvl'), bub = lvl.querySelector('.lb'), hint = lvl.querySelector('.lhint');
  lvl.classList.add('pk');
  const ang = ((Math.random() * 8) | 0) * Math.PI / 4, px = Math.cos(ang) * PR, py = Math.sin(ang) * PR;
  // el hoyo va debajo de la bolita; la flecha, entre la bolita (que arranca un poco del lado contrario) y el hoyo
  bub.insertAdjacentHTML('beforebegin', `<i class="lp" style="transform:translate(${(px / .26 * 50).toFixed(1)}%, ${(py / .26 * 50).toFixed(1)}%)"></i>`
    + `<svg class="la" viewBox="-50 -50 100 100" aria-hidden="true" style="rotate:${(ang * 180 / Math.PI).toFixed(0)}deg"><path d="M-2,-7 L5,0 L-2,7 M5,-7 L12,0 L5,7"/></svg>`);
  let x = -Math.cos(ang) * .2, y = -Math.sin(ang) * .2, vx = 0, vy = 0, won = false, base = null, finger = null, botOn = false, wallT = 0;
  const off = drag(lvl, { down(e) { finger = e; }, move(e) { finger = e; }, up() { finger = null; } });
  hint.textContent = hasTilt() ? 'INCLINA' : 'ARRASTRA';
  bub.style.transform = `translate(${(x / .22 * 50).toFixed(1)}%, ${(y / .22 * 50).toFixed(1)}%)`;
  let bt = reaction();
  return {
    update(dt) {
      if (won) return;
      let ax = 0, ay = 0;
      if (hasTilt() && !botOn) {
        if (!base || base.ang !== tilt.ang) base = { x: tilt.x, y: tilt.y, ang: tilt.ang };
        // más sensible que ¡CENTRA! y con una zona muerta chica: un toque de muñeca basta, el temblor de la mano no
        const dx = tilt.x - base.x, dy = tilt.y - base.y, m = Math.hypot(dx, dy), k = m < 3 ? 0 : (m - 3) / m * .55;
        ax = dx * k; ay = dy * k;
      }
      if (finger) {
        const R = lvl.offsetWidth / 2, [lx, ly] = toLocal(lvl, finger.clientX, finger.clientY);
        ax += ((lx - R) / R - x) * 22 - vx * 3; ay += ((ly - R) / R - y) * 22 - vy * 3;
      }
      vx += ax * dt; vy += ay * dt;
      vx *= 1 - 2.2 * dt; vy *= 1 - 2.2 * dt;
      x += vx * dt; y += vy * dt;
      const d = Math.hypot(x, y);
      if (d > RMAX) {
        const nx = x / d, ny = y / d, vn = vx * nx + vy * ny;
        x = nx * RMAX; y = ny * RMAX;
        if (vn > 0) { vx -= vn * nx * 1.4; vy -= vn * ny * 1.4; if (vn > .4 && wallT <= 0) { ctx.S.detent(.6); ctx.haptic(6); wallT = .15; } }
      }
      wallT -= dt;
      bub.style.transform = `translate(${(x / .22 * 50).toFixed(1)}%, ${(y / .22 * 50).toFixed(1)}%)`;
      if (Math.hypot(x - px, y - py) < CATCH) { // cae al hoyo
        won = true;
        bub.style.transform = `translate(${(px / .22 * 50).toFixed(1)}%, ${(py / .22 * 50).toFixed(1)}%)`;
        bub.animate([{ scale: 1 }, { scale: .55 }], { duration: 160, easing: 'ease-in', fill: 'forwards' });
        const c = center(bub); ctx.win(c.x, c.y);
      }
    },
    auto(dt, f) {
      if ((bt += dt) < 0 || won) { const c = center(bub); f.at(c.x, c.y); return; }
      botOn = true;
      const c = center(lvl), b = center(bub), r = lvl.getBoundingClientRect().width / 2;
      const gx = c.x + px * r, gy = c.y + py * r, t = Math.min(1, bt * 3);
      const fx = b.x + (gx - b.x) * t, fy = b.y + (gy - b.y) * t;
      f.at(fx, fy); f.press(true);
      finger = { clientX: fx, clientY: fy };
    },
    stop: off,
  };
}
