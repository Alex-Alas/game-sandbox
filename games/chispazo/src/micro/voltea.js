// ORIENTACIÓN · ¡VOLTEA!: girar el teléfono (parado ↔ acostado). El tablero entero se reacomoda al hacerlo.
// Sin poder girar la pantalla (compu), se gira el teléfono dibujado con el dedo un cuarto de vuelta.
import { landscape } from '../sensors.js';
import { drag, center, ptrAngle, angDiff } from './util.js';

export default {
  id: 'voltea', name: 'ORIENTACIÓN', verb: '¡VOLTEA!', dur: 5.4,
  build(pb) {
    pb.innerHTML = `<div class="mg rot"><svg viewBox="-50 -50 100 100" aria-hidden="true"><path class="arc" d="M-30,-30 A42,42 0 0 1 30,-30"/><path class="tip" d="M36,-36 L24,-36 L33,-25 Z"/></svg><div class="phone"></div></div>`;
  },
  start(pb, ctx) {
    this.build(pb);
    const rot = pb.querySelector('.rot'), phone = rot.querySelector('.phone');
    const was = landscape();
    let a = 0, prev = null, won = false;
    const win = () => { if (won) return; won = true; const c = center(rot); ctx.win(c.x, c.y); };
    const onResize = () => { if (landscape() !== was) win(); };
    addEventListener('resize', onResize);
    const off = drag(rot, {
      down(e) { prev = ptrAngle(center(rot), e); rot.classList.add('drag'); },
      move(e) {
        if (prev == null) return;
        const p = ptrAngle(center(rot), e); a += angDiff(p, prev); prev = p;
        phone.style.rotate = a + 'deg';
        if (Math.abs(a) >= 80) { phone.style.rotate = Math.sign(a) * 90 + 'deg'; ctx.S.click(.6); win(); }
      },
      up() { prev = null; if (!won) { phone.style.rotate = '0deg'; rot.classList.remove('drag'); } },
    });
    return { stop() { off(); removeEventListener('resize', onResize); } };
  },
};
