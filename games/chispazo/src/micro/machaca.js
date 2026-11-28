// BOTÓN · ¡MACHACA!: tocar N veces antes de que se acabe el tiempo. Cada dedo cuenta (se puede con dos).
import { pop, squash } from '../motion.js';

const C = 2 * Math.PI * 45;

export default {
  id: 'machaca', name: 'BOTÓN', verb: '¡MACHACA!', dur: 3.8,
  build(pb, n = 8) {
    pb.innerHTML = `<div class="mg mash"><svg viewBox="-50 -50 100 100" aria-hidden="true"><circle class="mr0" r="45"/><circle class="mr1" r="45" style="stroke-dasharray:${C} ${C};stroke-dashoffset:${C}"/></svg><button class="bigbtn" tabindex="-1" aria-label="Botón"><b>${n}</b></button></div>`;
  },
  start(pb, ctx) {
    const N = 6 + Math.min(6, ctx.level * 2);
    this.build(pb, N);
    const btn = pb.querySelector('.bigbtn'), lab = btn.querySelector('b'), ring = pb.querySelector('.mr1');
    let left = N;
    const h = (e) => {
      e.preventDefault();
      if (left <= 0) return;
      left--;
      const k = (N - left) / N;
      lab.textContent = left;
      ring.style.strokeDashoffset = C * (1 - k);
      squash(btn, 1.1, .86); pop(lab, 1.5);
      ctx.S.thump(Math.round(k * 7)); ctx.haptic(12);
      ctx.spark(e.clientX, e.clientY, 7);
      if (left === 0) ctx.win(e.clientX, e.clientY);
    };
    btn.addEventListener('pointerdown', h);
    return { stop() { btn.removeEventListener('pointerdown', h); } };
  },
};
