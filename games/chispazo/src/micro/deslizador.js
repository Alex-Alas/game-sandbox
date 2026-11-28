// DESLIZADOR · ¡AJUSTA!: llevar el valor a la franja. Gana al soltar dentro o al sostener medio segundo.
// Se acuesta o se para según la forma del panel (container query); el código mira la forma de la pista.
// Rendimiento: el valor (--v) solo mueve transformaciones (riel .frun y relleno), y los pointermove (en el teléfono
// llegan más de una vez por cuadro) se juntan: se aplica el último una vez por cuadro, en update.
import { clamp } from '../motion.js';
import { drag, center, R, reaction } from './util.js';

export default {
  id: 'deslizador', name: 'DESLIZADOR', verb: '¡AJUSTA!', dur: 4.2,
  build(pb) {
    const v = R(.1, .9);
    pb.innerHTML = `<div class="mg fader"><div class="ftrack" style="--v:${v.toFixed(3)}"><div class="fband"></div><div class="ffill"></div><div class="frun"><div class="fthumb"><b>${Math.round(v * 100)}</b></div></div></div></div>`;
  },
  start(pb, ctx) {
    const fader = pb.querySelector('.fader'), tr = fader.querySelector('.ftrack'), th = tr.querySelector('.fthumb'), lab = th.querySelector('b'), band = tr.querySelector('.fband');
    let v = +tr.style.getPropertyValue('--v'), hold = 0, won = false, step = Math.round(v * 20), wasIn = false;
    const w = Math.max(.13, .22 - ctx.level * .015);
    let b0;
    do b0 = R(0, 1 - w); while (Math.abs(b0 + w / 2 - v) < .3);
    tr.style.setProperty('--b0', b0.toFixed(3)); tr.style.setProperty('--b1', (b0 + w).toFixed(3));
    const inBand = () => v >= b0 && v <= b0 + w;
    const setV = (nv) => {
      v = clamp(nv);
      tr.style.setProperty('--v', v.toFixed(4)); lab.textContent = Math.round(v * 100);
      const s = Math.round(v * 20);
      if (s !== step) { step = s; ctx.S.detent(.8 + v * .7); ctx.haptic(3); }
      const isIn = inBand();
      if (isIn !== wasIn) { wasIn = isIn; band.classList.toggle('in', isIn); if (isIn) ctx.S.tick(2); }
    };
    let r = null; // la pista se mide al agarrar (leerla en cada movimiento forzaba un layout)
    const fromPtr = (e) => {
      r ??= tr.getBoundingClientRect();
      const vert = r.height > r.width;
      setV(vert ? 1 - (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width);
    };
    const win = () => { if (won) return; won = true; const c = center(th); ctx.win(c.x, c.y); };
    let pending = null;
    const off = drag(fader, {
      down(e) { r = null; th.classList.add('grab'); fromPtr(e); ctx.S.click(1.2); },
      move(e) { pending = { clientX: e.clientX, clientY: e.clientY }; },
      up(e) { if (e.type === 'pointerup') fromPtr(e); else if (pending) fromPtr(pending); pending = null; th.classList.remove('grab'); if (inBand()) win(); },
    });
    let bt = reaction();
    return {
      update(dt) {
        if (pending) { fromPtr(pending); pending = null; }
        hold = inBand() ? hold + dt : 0; if (hold > .5) win();
      },
      auto(dt, f) {
        const c = center(th); f.at(c.x, c.y);
        if ((bt += dt) < 0) return;
        f.press(true); th.classList.add('grab');
        const goal = b0 + w / 2, d = goal - v;
        if (Math.abs(d) > .01) setV(v + Math.sign(d) * Math.min(Math.abs(d), 1.3 * dt));
        else { f.press(false); th.classList.remove('grab'); win(); }
      },
      stop: off,
    };
  },
};
