// ORIENTACIÓN · ¡VOLTEA!: girar el teléfono (parado ↔ acostado). El tablero entero se reacomoda al hacerlo.
// Sin poder girar la pantalla (compu), se gira el teléfono dibujado con el dedo un cuarto de vuelta.
import { landscape } from '../sensors.js';
import { drag, center, ptrAngle, angDiff, polar, reaction } from './util.js';

export default {
  id: 'voltea', name: 'ORIENTACIÓN', verb: '¡VOLTEA!', dur: 5.4,
  build(pb) {
    pb.innerHTML = `<div class="mg rot"><svg viewBox="-50 -50 100 100" aria-hidden="true"><path class="arc" d="M-30,-31 A43,43 0 0 1 30,-31"/><path class="tip" d="M27,-38 L32,-30 L23,-27"/></svg><div class="phone"></div></div>`;
  },
  start(pb, ctx) {
    this.build(pb);
    const rot = pb.querySelector('.rot'), phone = rot.querySelector('.phone');
    const was = landscape();
    let a = 0, prev = null, won = false;
    const win = () => { if (won) return; won = true; const c = center(rot); ctx.win(c.x, c.y); };
    const onResize = () => { if (landscape() !== was) win(); };
    addEventListener('resize', onResize);
    const turn = (d) => {
      a += d; phone.style.rotate = a + 'deg';
      if (Math.abs(a) >= 80) { phone.style.rotate = Math.sign(a) * 90 + 'deg'; ctx.S.click(.6); win(); }
    };
    const off = drag(rot, {
      down(e) { prev = ptrAngle(center(rot), e); rot.classList.add('drag'); },
      move(e) { if (prev == null) return; const p = ptrAngle(center(rot), e); turn(angDiff(p, prev)); prev = p; },
      up() { prev = null; if (!won) { phone.style.rotate = '0deg'; rot.classList.remove('drag'); } },
    });
    let bt = reaction();
    return {
      auto(dt, f) {
        const c = center(rot), [px, py] = polar(a - 20, c.r.width * .3);
        f.at(c.x + px, c.y + py);
        if ((bt += dt) < 0 || won) return;
        rot.classList.add('drag'); f.press(true); turn(220 * dt);
      },
      stop() { off(); removeEventListener('resize', onResize); },
    };
  },
};
