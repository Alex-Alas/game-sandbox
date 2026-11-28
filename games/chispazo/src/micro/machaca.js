// BOTÓN · ¡MACHACA!: tocar N veces antes de que se acabe el tiempo. Cada dedo cuenta (se puede con dos).
import { pop, squash } from '../motion.js';
import { center, reaction } from './util.js';

const C = 2 * Math.PI * 46;

export default {
  id: 'machaca', name: 'BOTÓN', verb: '¡MACHACA!', dur: 3.8,
  build(pb, n = 8) {
    const dash = `stroke-dasharray:${C} ${C};stroke-dashoffset:${C}`;
    pb.innerHTML = `<div class="mg mash"><svg viewBox="-50 -50 100 100" aria-hidden="true"><circle class="mr0" r="46"/><circle class="mrh" r="46" style="${dash}"/><circle class="mr1" r="46" style="${dash}"/></svg><button class="bigbtn" tabindex="-1" aria-label="Botón"><b>${n}</b></button></div>`;
  },
  start(pb, ctx) {
    const N = 6 + Math.min(6, ctx.level * 2);
    this.build(pb, N);
    const btn = pb.querySelector('.bigbtn'), lab = btn.querySelector('b'), rings = pb.querySelectorAll('.mr1, .mrh');
    let left = N;
    const hit = (x, y) => {
      if (left <= 0) return;
      left--;
      const k = (N - left) / N;
      lab.textContent = left;
      rings.forEach((r) => { r.style.strokeDashoffset = C * (1 - k); });
      squash(btn, 1.08, .9); pop(lab, 1.4);
      ctx.S.thump(Math.round(k * 7)); ctx.haptic(12);
      ctx.spark(x, y, 5);
      if (left === 0) ctx.win(x, y);
    };
    const h = (e) => { e.preventDefault(); hit(e.clientX, e.clientY); };
    btn.addEventListener('pointerdown', h);
    let bt = reaction();
    return {
      auto(dt, f) {
        const c = center(btn), x = c.x + Math.sin(bt * 31) * 10, y = c.y + Math.cos(bt * 23) * 10;
        f.at(x, y);
        if ((bt += dt) > .1) { bt = 0; f.tap(); hit(x, y); }
      },
      stop() { btn.removeEventListener('pointerdown', h); },
    };
  },
};
