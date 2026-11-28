// PERILLA · ¡GIRA!: girar hasta la marca y sostener ahí un instante. Cada 10° es un detente con clic y vibración.
import { pop, after } from '../motion.js';
import { drag, center, ptrAngle, angDiff, polar, R, reaction } from './util.js';

const RT = 40, HOLD = .3;
const arc = (a0, a1, r) => { const [x0, y0] = polar(a0, r), [x1, y1] = polar(a1, r); return `M${x0.toFixed(2)},${y0.toFixed(2)} A${r},${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)},${y1.toFixed(2)}`; };

export default {
  id: 'perilla', name: 'PERILLA', verb: '¡GIRA!', dur: 4.4,
  build(pb) {
    const ticks = Array.from({ length: 36 }, (_, i) => {
      const [x0, y0] = polar(i * 10, 45.5), [x1, y1] = polar(i * 10, i % 3 ? 48 : 50);
      return `<line class="dtick" x1="${x0.toFixed(2)}" y1="${y0.toFixed(2)}" x2="${x1.toFixed(2)}" y2="${y1.toFixed(2)}"/>`;
    }).join('');
    const a = Math.round(R(0, 36)) * 10;
    pb.innerHTML = `<div class="mg dial" data-a="${a}"><svg viewBox="-50 -50 100 100" aria-hidden="true"><path class="dtarget-h"/><path class="dtarget"/><path class="dhold"/><circle class="dtdot" r="1.8"/>${ticks}</svg><div class="knob" style="transform:rotate(${a}deg)"><i></i></div></div>`;
  },
  start(pb, ctx) {
    const dial = pb.querySelector('.dial'), knob = dial.querySelector('.knob'), ticks = [...dial.querySelectorAll('.dtick')];
    const tgtEl = dial.querySelector('.dtarget'), tgtH = dial.querySelector('.dtarget-h'), holdEl = dial.querySelector('.dhold'), dot = dial.querySelector('.dtdot');
    let a = +dial.dataset.a, prev = null, hold = 0, shownHold = -1, last = Math.round(a / 10), won = false;
    const half = Math.max(11, 18 - ctx.level * 1.5);
    const tgt = a + (Math.random() < .5 ? -1 : 1) * R(100, 200);
    tgtEl.setAttribute('d', arc(tgt - half, tgt + half, RT)); tgtH.setAttribute('d', arc(tgt - half, tgt + half, RT));
    const [dx, dy] = polar(tgt, 47.5); dot.setAttribute('cx', dx.toFixed(2)); dot.setAttribute('cy', dy.toFixed(2));
    tgtEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'steps(4)' });
    const turn = (d) => {
      a += d; knob.style.transform = `rotate(${a}deg)`;
      const t = Math.round(a / 10);
      if (t !== last) { // detente
        const lit = ticks[((t % 36) + 36) % 36];
        lit.classList.add('lit'); after(140, () => lit.classList.remove('lit'));
        ctx.S.detent(1 + (t - last > 0 ? .15 : 0)); ctx.haptic(4); last = t;
      }
    };
    const off = drag(dial, {
      down(e) { prev = ptrAngle(center(dial), e); pop(knob, 1.05); },
      move(e) { if (prev == null) return; const p = ptrAngle(center(dial), e); turn(angDiff(p, prev)); prev = p; },
      up() { prev = null; },
    });
    let bt = reaction();
    return {
      update(dt) {
        if (won) return;
        const inZone = Math.abs(angDiff(a, tgt)) <= half;
        hold = inZone ? hold + dt : Math.max(0, hold - dt * 2);
        const h = Math.round(Math.min(1, hold / HOLD) * 40);
        if (h !== shownHold) { shownHold = h; holdEl.setAttribute('d', h ? arc(tgt - half, tgt - half + h / 40 * half * 2 + .01, RT) : ''); }
        if (hold >= HOLD) { won = true; const c = center(knob); ctx.win(c.x, c.y); }
      },
      auto(dt, f) {
        const c = center(knob), [px, py] = polar(a, c.r.width * .36);
        f.at(c.x + px, c.y + py);
        if ((bt += dt) < 0) return;
        f.press(true);
        const d = angDiff(tgt, a);
        if (Math.abs(d) > 2) turn(Math.sign(d) * Math.min(Math.abs(d), 330 * dt));
      },
      stop: off,
    };
  },
};
