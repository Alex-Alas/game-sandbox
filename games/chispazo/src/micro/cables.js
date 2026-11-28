// CABLES · ¡CONECTA!: arrastrar cada enchufe que late hasta el zócalo de su color.
// El cable cuelga con una comba que se mueve con resorte (se atrasa y rebota al mover el dedo).
import { SP } from '../motion.js';
import { center, toLocal, shuffle, reaction } from './util.js';

const NS = 'http://www.w3.org/2000/svg';
function path(a, b, sag) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const c0 = [a[0] + dx * .25, a[1] + dy * .25 + sag], c1 = [a[0] + dx * .75, a[1] + dy * .75 + sag];
  return `M${a[0].toFixed(1)},${a[1].toFixed(1)} C${c0[0].toFixed(1)},${c0[1].toFixed(1)} ${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${b[0].toFixed(1)},${b[1].toFixed(1)}`;
}

export default {
  id: 'cables', name: 'CABLES', verb: '¡CONECTA!', dur: (c) => (c < 1 ? 4.2 : c < 3 ? 5.2 : 6),
  build(pb) {
    pb.innerHTML = `<div class="mg cab"><svg aria-hidden="true"></svg>`
      + `<div class="col">${[1, 2, 3].map((k) => `<div class="plug" style="--pc:var(--k${k})" data-k="${k}"></div>`).join('')}</div>`
      + `<div class="col">${shuffle([1, 2, 3]).map((k) => `<div class="sock" style="--pc:var(--k${k})" data-k="${k}"></div>`).join('')}</div></div>`;
  },
  start(pb, ctx) {
    this.build(pb);
    const cab = pb.querySelector('.cab'), svg = cab.querySelector('svg');
    const fit = () => svg.setAttribute('viewBox', `0 0 ${cab.offsetWidth} ${cab.offsetHeight}`);
    fit();
    const plugs = [...cab.querySelectorAll('.plug')], socks = [...cab.querySelectorAll('.sock')];
    const nReq = ctx.level < 1 ? 1 : ctx.level < 3 ? 2 : 3;
    const req = shuffle(plugs).slice(0, nReq);
    plugs.forEach((p) => { p.classList.toggle('req', req.includes(p)); p.classList.toggle('off', !req.includes(p)); });
    const lc = (el) => { const c = center(el); return toLocal(cab, c.x, c.y); };
    const sockOf = (k) => socks.find((s) => s.dataset.k === k);
    let left = nReq, won = false;
    const live = [], fixed = []; // cables en el aire: { a, b, sag, sv, o, f, plug, id, anim? }; fixed: ya enchufados
    const mk = (cls, k) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('class', cls); p.style.setProperty('--pc', `var(--k${k})`); svg.appendChild(p); return p; };
    const draw = (c) => { const d = path(c.a, c.b, c.sag); c.o.setAttribute('d', d); c.f.setAttribute('d', d); };
    // anima la punta del cable hasta `to` en `ms` y llama a `then` al llegar
    const glide = (c, to, ms, ease, then) => {
      const from = c.b.slice(); let t = 0;
      c.anim = (dt) => { t = Math.min(1, t + dt * 1000 / ms); const e = ease(t); c.b = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e]; if (t >= 1) { c.anim = null; then?.(); } };
    };
    const begin = (plug, id, x, y) => {
      const k = plug.dataset.k, c = { a: lc(plug), b: toLocal(cab, x, y), sag: 0, sv: 0, o: mk('cable-o', k), f: mk('cable', k), plug, id };
      plug.classList.remove('req'); live.push(c); draw(c); ctx.S.click(.7); ctx.haptic(6);
      return c;
    };
    const end = (c) => {
      const k = c.plug.dataset.k;
      const hit = socks.find((s) => { const sc = lc(s); return Math.hypot(sc[0] - c.b[0], sc[1] - c.b[1]) < s.offsetWidth * .95; });
      if (hit && hit.dataset.k === k && !hit.classList.contains('done')) {
        hit.classList.add('done'); c.plug.classList.add('done');
        c.sock = hit; glide(c, lc(hit), 120, (t) => t, () => { c.sag = 0; draw(c); live.splice(live.indexOf(c), 1); fixed.push(c); });
        hit.animate([{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], SP.pop);
        const sc = center(hit); ctx.S.plug(); ctx.haptic(15); ctx.spark(sc.x, sc.y, 10);
        if (--left === 0) { won = true; ctx.win(sc.x, sc.y); }
      } else { // se suelta: el cable vuelve al enchufe
        glide(c, c.a, 200, (t) => 1 - (1 - t) ** 3, () => { live.splice(live.indexOf(c), 1); c.o.remove(); c.f.remove(); });
        if (hit) { ctx.S.zap(); ctx.haptic(35); hit.animate([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], { duration: 160, iterations: 2 }); }
        if (!c.plug.classList.contains('done')) c.plug.classList.add('req');
      }
    };
    const offs = req.map((plug) => {
      const down = (e) => {
        if (plug.classList.contains('done') || won || live.some((q) => q.plug === plug)) return;
        e.preventDefault();
        try { plug.setPointerCapture(e.pointerId); } catch { /* nada */ }
        begin(plug, e.pointerId, e.clientX, e.clientY);
      };
      const move = (e) => { const c = live.find((q) => q.id === e.pointerId && q.plug === plug && !q.anim); if (c) c.b = toLocal(cab, e.clientX, e.clientY); };
      const up = (e) => { const c = live.find((q) => q.id === e.pointerId && q.plug === plug && !q.anim); if (c) end(c); };
      plug.addEventListener('pointerdown', down); plug.addEventListener('pointermove', move);
      plug.addEventListener('pointerup', up); plug.addEventListener('pointercancel', up);
      return () => { plug.removeEventListener('pointerdown', down); plug.removeEventListener('pointermove', move); plug.removeEventListener('pointerup', up); plug.removeEventListener('pointercancel', up); };
    });
    // al girar la pantalla el panel cambia de forma: los cables se vuelven a anclar a sus enchufes y zócalos
    const onResize = () => requestAnimationFrame(() => {
      fit();
      for (const c of live) { // el que está en la mano se corre con su enchufe; el que vuela, va a su nuevo destino
        const ra = c.a; c.a = lc(c.plug);
        c.b = c.sock ? lc(c.sock) : [c.b[0] + c.a[0] - ra[0], c.b[1] + c.a[1] - ra[1]];
        draw(c);
      }
      for (const c of fixed) { c.a = lc(c.plug); c.b = lc(c.sock); draw(c); }
    });
    addEventListener('resize', onResize);
    let bt = reaction(), bot = null;
    return {
      update(dt) { // la comba: resorte hacia el peso del cable según su largo
        for (const c of live.slice()) {
          c.anim?.(dt);
          const len = Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1]), goal = c.anim === null && c.plug.classList.contains('done') ? 0 : Math.min(60, len * .3);
          c.sv += ((goal - c.sag) * 140 - c.sv * 9) * dt; c.sag += c.sv * dt;
          draw(c);
        }
      },
      auto(dt, f) {
        if ((bt += dt) < 0 || won) return;
        if (!bot) { // agarra el siguiente enchufe pendiente
          const plug = req.find((p) => !p.classList.contains('done'));
          if (!plug) return;
          const pc = center(plug); f.at(pc.x, pc.y); f.press(true);
          const c = begin(plug, 'bot', pc.x, pc.y), sc = center(sockOf(plug.dataset.k));
          bot = c;
          glide(c, toLocal(cab, sc.x, sc.y), 420, (t) => t * t * (3 - 2 * t), () => { end(c); f.press(false); bot = null; bt = -.12; });
        } else {
          const r = cab.getBoundingClientRect(), k = r.width / cab.offsetWidth;
          f.at(r.left + bot.b[0] * k, r.top + bot.b[1] * k);
        }
      },
      stop() { offs.forEach((fn) => fn()); removeEventListener('resize', onResize); },
    };
  },
};
