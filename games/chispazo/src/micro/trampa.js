// BOTÓN ROJO · ¡NO TOQUES!: el panel provoca y gana el que aguanta. Se resuelve al acabarse el tiempo.
import { pop } from '../motion.js';

const TEASE = ['PULSA', 'VAMOS', 'TÓCAME', 'UNA VEZ', '¿NO?'];

export default {
  id: 'trampa', name: 'BOTÓN ROJO', verb: '¡NO TOQUES!', dur: 2.6, winOnTimeout: true, winMsg: 'AGUANTASTE',
  build(pb) { pb.innerHTML = '<div class="mg trap"><button class="trapbtn" tabindex="-1">PULSA</button></div>'; },
  start(pb, ctx) {
    this.build(pb);
    const mg = pb.querySelector('.trap'), btn = mg.querySelector('.trapbtn');
    let t = 0, i = 0;
    const h = (e) => { e.preventDefault(); ctx.fail(e.clientX, e.clientY, 'TE DIJE'); };
    mg.addEventListener('pointerdown', h);
    return {
      update(dt) {
        t += dt;
        if (t > .65) { t = 0; i = (i + 1) % TEASE.length; btn.textContent = TEASE[i]; pop(btn, 1.1); ctx.S.tick(-2); }
      },
      auto() { /* el piloto sabe aguantarse */ },
      stop() { mg.removeEventListener('pointerdown', h); },
    };
  },
};
