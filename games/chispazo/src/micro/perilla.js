// PERILLA · ¡GIRA!: girar hasta la marca y sostener ahí un instante. Cada 10° es un detente con clic y vibración.
import { pop } from '../motion.js';
import { drag, center, ptrAngle, angDiff, polar, R } from './util.js';

const RT = 38, HOLD = .3;
const arc = (a0, a1, r) => { const [x0, y0] = polar(a0, r), [x1, y1] = polar(a1, r); return `M${x0.toFixed(2)},${y0.toFixed(2)} A${r},${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)},${y1.toFixed(2)}`; };

export default {
  id: 'perilla', name: 'PERILLA', verb: '¡GIRA!', dur: 4.4,
  build(pb) {
    const ticks = Array.from({ length: 36 }, (_, i) => {
      const [x0, y0] = polar(i * 10, 44), [x1, y1] = polar(i * 10, i % 3 ? 47.5 : 49.5);
      return `<line class="dtick" x1="${x0.toFixed(2)}" y1="${y0.toFixed(2)}" x2="${x1.toFixed(2)}" y2="${y1.toFixed(2)}"/>`;
    }).join('');
    const a = Math.round(R(0, 36)) * 10;
    pb.innerHTML = `<div class="mg dial" data-a="${a}"><svg viewBox="-50 -50 100 100" aria-hidden="true"><path class="dtarget"/><path class="dhold"/>${ticks}</svg><div class="knob" style="transform:rotate(${a}deg)"><i></i></div></div>`;
  },
  start(pb, ctx) {
    const dial = pb.querySelector('.dial'), knob = dial.querySelector('.knob'), ticks = [...dial.querySelectorAll('.dtick')];
    const tgtEl = dial.querySelector('.dtarget'), holdEl = dial.querySelector('.dhold');
    let a = +dial.dataset.a, prev = null, hold = 0, last = Math.round(a / 10), won = false;
    const half = Math.max(11, 18 - ctx.level * 1.5);
    const tgt = a + (Math.random() < .5 ? -1 : 1) * R(100, 200);
    tgtEl.setAttribute('d', arc(tgt - half, tgt + half, RT));
    tgtEl.animate([{ strokeWidth: 16, opacity: 0 }, { strokeWidth: 6, opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.16,1,.3,1)' });
    const render = () => { knob.style.transform = `rotate(${a}deg)`; };
    const off = drag(dial, {
      down(e) { prev = ptrAngle(center(dial), e); pop(knob, 1.06); },
      move(e) {
        if (prev == null) return;
        const p = ptrAngle(center(dial), e);
        a += angDiff(p, prev); prev = p; render();
        const t = Math.round(a / 10);
        if (t !== last) { // detente
          const lit = ticks[((t % 36) + 36) % 36];
          lit.classList.add('lit'); setTimeout(() => lit.classList.remove('lit'), 140);
          ctx.S.detent(1 + (t - last > 0 ? .15 : 0)); ctx.haptic(4); last = t;
        }
      },
      up() { prev = null; },
    });
    return {
      update(dt) {
        if (won) return;
        const inZone = Math.abs(angDiff(a, tgt)) <= half;
        hold = inZone ? hold + dt : Math.max(0, hold - dt * 2);
        holdEl.setAttribute('d', hold > 0 ? arc(tgt - half, tgt - half + Math.min(1, hold / HOLD) * half * 2 + .01, RT) : '');
        if (hold >= HOLD) { won = true; const c = center(knob); ctx.win(c.x, c.y); }
      },
      stop: off,
    };
  },
};
