// BOTÓN · ¡MACHACA!: tocar N veces antes de que se acabe el tiempo. Cada dedo cuenta (se puede con dos).
// Rendimiento (machacar son 8–10 toques por segundo en el teléfono): el botón y el aro viven en su propia capa mientras
// el panel corre (.panel.active), así el rebote no repinta las sombras ni el degradado; cada toque reinicia la misma
// animación (no se apilan) y el aro avanza de un salto, sin transición que repinte en cada cuadro.
import { SP } from '../motion.js';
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
    // una sola animación por elemento, reiniciada en cada toque
    const bump = btn.animate([{ transform: 'scale(1.08, .9)' }, { transform: 'none' }], SP.wob);
    const num = lab.animate([{ transform: 'scale(1.4)' }, { transform: 'none' }], SP.pop);
    bump.finish(); num.finish();
    const replay = (a) => { a.currentTime = 0; a.play(); };
    let left = N, sparkT = 0;
    const hit = (x, y) => {
      if (left <= 0) return;
      left--;
      const k = (N - left) / N;
      lab.textContent = left;
      const off = (C * (1 - k)).toFixed(1);
      rings.forEach((r) => { r.style.strokeDashoffset = off; });
      replay(bump); replay(num);
      ctx.S.thump(Math.round(k * 7)); ctx.haptic(12);
      const now = performance.now();
      if (now - sparkT > 90) { sparkT = now; ctx.spark(x, y, 4); } // con dos dedos a full, chispas a lo sumo ~11 veces por segundo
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
