// PALANCAS · ¡IGUALA!: cuatro interruptores; las luces de arriba dicen cómo tienen que quedar.
import { SP, squash } from '../motion.js';
import { center, shuffle, reaction } from './util.js';

export default {
  id: 'palancas', name: 'PALANCAS', verb: '¡IGUALA!', dur: 4.8,
  build(pb) {
    pb.innerHTML = `<div class="mg sws">${'<div class="swc"><i class="tled"></i><button class="sw" tabindex="-1" aria-label="Interruptor"><i></i></button></div>'.repeat(4)}</div>`;
    pb.querySelectorAll('.sw').forEach((s) => s.classList.toggle('on', Math.random() < .5));
  },
  start(pb, ctx) {
    this.build(pb);
    const sws = [...pb.querySelectorAll('.sw')], leds = [...pb.querySelectorAll('.tled')];
    const on = (s) => s.classList.contains('on');
    const k = Math.min(4, 2 + (ctx.level >= 2 ? 1 : 0) + (Math.random() < .3 ? 1 : 0));
    const target = sws.map(on);
    shuffle([0, 1, 2, 3]).slice(0, k).forEach((i) => { target[i] = !target[i]; });
    leds.forEach((l, i) => {
      l.classList.toggle('on', target[i]);
      l.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { ...SP.pop, delay: 100 + i * 50, fill: 'backwards' });
    });
    let done = false;
    const mark = () => leds.forEach((l, i) => l.classList.toggle('ok', on(sws[i]) === target[i]));
    mark();
    const toggle = (i) => {
      if (done) return;
      const s = sws[i];
      s.classList.toggle('on');
      const c = center(s);
      ctx.S.click(on(s) ? 1.15 : .8); ctx.haptic(8);
      squash(s.querySelector('i'), 1.18, .8);
      ctx.spark(c.x, c.y + (on(s) ? -c.r.height * .3 : c.r.height * .3), 4);
      mark();
      if (on(s) === target[i]) leds[i].animate([{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }], SP.pop);
      if (sws.every((x, j) => on(x) === target[j])) { done = true; ctx.win(c.x, c.y); }
    };
    const hs = sws.map((s, i) => { const h = (e) => { e.preventDefault(); toggle(i); }; s.addEventListener('pointerdown', h); return h; });
    let bt = reaction();
    return {
      auto(dt, f) {
        const i = sws.findIndex((s, j) => on(s) !== target[j]);
        if (i < 0) return;
        const c = center(sws[i]); f.at(c.x, c.y);
        if ((bt += dt) > .26) { bt = 0; f.tap(); toggle(i); }
      },
      stop() { sws.forEach((s, i) => s.removeEventListener('pointerdown', hs[i])); },
    };
  },
};
