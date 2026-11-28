// TECLADO · ¡REPITE!: mirar la secuencia que se enciende y repetirla. Una tecla equivocada falla.
import { pop, after } from '../motion.js';
import { center } from './util.js';

export default {
  id: 'repite', name: 'TECLADO', verb: '¡REPITE!', dur: (c) => 3.9 + (c >= 3 ? 4 : 3) * .5,
  build(pb) {
    pb.innerHTML = `<div class="mg pad">${'<button class="key" tabindex="-1" aria-label="Tecla"></button>'.repeat(9)}</div>`;
    pb.querySelectorAll('.key')[(Math.random() * 9) | 0].classList.add('lit'); // una luz de reposo
  },
  start(pb, ctx) {
    this.build(pb);
    const pad = pb.querySelector('.pad'), keys = [...pad.querySelectorAll('.key')];
    keys.forEach((k) => k.classList.remove('lit'));
    const len = ctx.level >= 3 ? 4 : 3, seq = [];
    while (seq.length < len) { const k = (Math.random() * 9) | 0; if (k !== seq[seq.length - 1]) seq.push(k); }
    let t = ctx.multi ? -.55 : -.8, shown = -1, pos = 0, phase = 'watch', done = false; // espera a que se apague la orden
    const flash = (k, cls = 'lit', ms = 260) => { keys[k].classList.add(cls); after(ms, () => keys[k].classList.remove(cls)); };
    const press = (k) => {
      if (phase !== 'input' || done) return;
      const key = keys[k];
      key.classList.add('down'); after(90, () => key.classList.remove('down'));
      const c = center(key);
      if (k === seq[pos]) {
        flash(k, 'lit', 180); ctx.S.key(pos + 2); ctx.haptic(8); ctx.spark(c.x, c.y, 5);
        if (++pos === len) { done = true; ctx.win(c.x, c.y); }
      } else { done = true; flash(k, 'err', 400); ctx.fail(c.x, c.y, 'ESA NO'); }
    };
    const hs = keys.map((key, k) => { const h = (e) => { e.preventDefault(); press(k); }; key.addEventListener('pointerdown', h); return h; });
    let bt = -.3;
    return {
      update(dt) {
        if (phase !== 'watch') return;
        t += dt;
        const i = Math.floor(t / .42);
        if (t >= 0 && i !== shown && i < len) { shown = i; flash(seq[i], 'lit', 300); pop(keys[seq[i]], 1.1); ctx.S.key(i + 2); }
        if (i >= len) phase = 'input';
      },
      auto(dt, f) {
        if (phase !== 'input' || done) return;
        const c = center(keys[seq[pos]]); f.at(c.x, c.y);
        if ((bt += dt) > .24) { bt = 0; f.tap(); press(seq[pos]); }
      },
      stop() { keys.forEach((k, i) => k.removeEventListener('pointerdown', hs[i])); },
    };
  },
};
