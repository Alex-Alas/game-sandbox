// CABLES · ¡CONECTA!: arrastrar cada enchufe que parpadea hasta el zócalo de su color.
// El cable cuelga con una comba que se mueve con resorte (se atrasa y rebota al mover el dedo).
import { SP } from '../motion.js';
import { center, toLocal, shuffle } from './util.js';

const NS = 'http://www.w3.org/2000/svg';
function path(a, b, sag) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const c0 = [a[0] + dx * .25, a[1] + dy * .25 + sag], c1 = [a[0] + dx * .75, a[1] + dy * .75 + sag];
  return `M${a[0].toFixed(1)},${a[1].toFixed(1)} C${c0[0].toFixed(1)},${c0[1].toFixed(1)} ${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${b[0].toFixed(1)},${b[1].toFixed(1)}`;
}

export default {
  id: 'cables', name: 'CABLES', verb: '¡CONECTA!', dur: c => (c < 1 ? 4.2 : c < 3 ? 5.2 : 6),
  build(pb) {
    pb.innerHTML = `<div class="mg cab"><svg aria-hidden="true"></svg>`
      + `<div class="col">${[1, 2, 3].map((k) => `<div class="plug" style="--pc:var(--k${k})" data-k="${k}"></div>`).join('')}</div>`
      + `<div class="col">${shuffle([1, 2, 3]).map((k) => `<div class="sock" style="--pc:var(--k${k})" data-k="${k}"></div>`).join('')}</div></div>`;
  },
  start(pb, ctx) {
    this.build(pb);
    const cab = pb.querySelector('.cab'), svg = cab.querySelector('svg');
    svg.setAttribute('viewBox', `0 0 ${cab.offsetWidth} ${cab.offsetHeight}`);
    const plugs = [...cab.querySelectorAll('.plug')], socks = [...cab.querySelectorAll('.sock')];
    const nReq = ctx.level < 1 ? 1 : ctx.level < 3 ? 2 : 3;
    const req = shuffle(plugs).slice(0, nReq);
    plugs.forEach((p) => { p.classList.toggle('req', req.includes(p)); p.classList.toggle('off', !req.includes(p)); });
    const lc = (el) => { const c = center(el); return toLocal(cab, c.x, c.y); };
    let left = nReq, won = false;
    const live = []; // cables en el aire: { a, b, sag, sv, o, f, plug, id }
    const mk = (cls, k) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('class', cls); p.style.setProperty('--pc', `var(--k${k})`); svg.appendChild(p); return p; };
    const draw = (c) => { const d = path(c.a, c.b, c.sag); c.o.setAttribute('d', d); c.f.setAttribute('d', d); };
    const offs = req.map((plug) => {
      const k = plug.dataset.k;
      const down = (e) => {
        if (plug.classList.contains('done') || won) return;
        e.preventDefault();
        try { plug.setPointerCapture(e.pointerId); } catch { /* nada */ }
        const a = lc(plug), c = { a, b: toLocal(cab, e.clientX, e.clientY), sag: 0, sv: 0, o: mk('cable-o', k), f: mk('cable', k), plug, id: e.pointerId };
        plug.classList.remove('req');
        live.push(c); draw(c); ctx.S.click(.7); ctx.haptic(6);
      };
      const move = (e) => { const c = live.find((q) => q.id === e.pointerId && q.plug === plug); if (c) c.b = toLocal(cab, e.clientX, e.clientY); };
      const up = (e) => {
        const c = live.find((q) => q.id === e.pointerId && q.plug === plug);
        if (!c) return;
        live.splice(live.indexOf(c), 1);
        const hit = socks.find((s) => { const sc = lc(s); return Math.hypot(sc[0] - c.b[0], sc[1] - c.b[1]) < s.offsetWidth * .95; });
        if (hit && hit.dataset.k === k && !hit.classList.contains('done')) {
          const to = lc(hit), from = c.b.slice(), t0 = performance.now();
          hit.classList.add('done'); plug.classList.add('done');
          const snap = (now) => { const t = Math.min(1, (now - t0) / 140); c.b = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]; c.sag = 8 * (1 - t); draw(c); if (t < 1) requestAnimationFrame(snap); };
          requestAnimationFrame(snap);
          hit.animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], SP.wob);
          const sc = center(hit); ctx.S.plug(); ctx.haptic(15); ctx.spark(sc.x, sc.y, 12);
          if (--left === 0) { won = true; ctx.win(sc.x, sc.y); }
        } else { // se suelta: el cable vuelve al enchufe
          const from = c.b.slice(), t0 = performance.now();
          const back = (now) => { const t = Math.min(1, (now - t0) / 200), e2 = 1 - (1 - t) ** 3; c.b = [from[0] + (c.a[0] - from[0]) * e2, from[1] + (c.a[1] - from[1]) * e2]; draw(c); if (t < 1) requestAnimationFrame(back); else { c.o.remove(); c.f.remove(); } };
          requestAnimationFrame(back);
          if (hit) { ctx.S.zap(); ctx.haptic(35); hit.animate([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], { duration: 160, iterations: 2 }); }
          if (!plug.classList.contains('done')) plug.classList.add('req');
        }
      };
      plug.addEventListener('pointerdown', down); plug.addEventListener('pointermove', move);
      plug.addEventListener('pointerup', up); plug.addEventListener('pointercancel', up);
      return () => { plug.removeEventListener('pointerdown', down); plug.removeEventListener('pointermove', move); plug.removeEventListener('pointerup', up); plug.removeEventListener('pointercancel', up); };
    });
    return {
      update(dt) { // la comba: resorte hacia el peso del cable según su largo
        for (const c of live) {
          const len = Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1]), goal = Math.min(70, len * .32);
          c.sv += ((goal - c.sag) * 140 - c.sv * 9) * dt; c.sag += c.sv * dt;
          draw(c);
        }
      },
      stop() { offs.forEach((f) => f()); },
    };
  },
};
