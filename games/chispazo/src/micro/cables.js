// CABLES · ¡CONECTA!: arrastrar cada enchufe que late hasta el zócalo de su color (se agarra y encaja por cercanía).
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
    // Precisión: el enchufe se agarra tocando cerca (el más cercano de los pendientes, no hace falta acertarle al
    // círculo) y el cable entra solo en cuanto la punta pasa cerca de su zócalo, sin esperar a soltar. Al soltar,
    // cuenta el zócalo libre más cercano dentro de un radio generoso.
    const near = (list, pt, rad) => {
      let best = null, bd = rad;
      for (const el of list) { const q = lc(el), d = Math.hypot(q[0] - pt[0], q[1] - pt[1]); if (d < bd) { bd = d; best = el; } }
      return best;
    };
    const gap = (els) => { let m = Infinity; const ps = els.map(lc); for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) m = Math.min(m, Math.hypot(ps[i][0] - ps[j][0], ps[i][1] - ps[j][1])); return m; };
    const grabR = () => Math.max(plugs[0].offsetWidth * 1.3, gap(plugs) * .5);
    const catchR = () => Math.max(socks[0].offsetWidth * 1.3, gap(socks) * .6); // gana el más cercano: el radio puede ser generoso
    const snapR = () => Math.max(socks[0].offsetWidth * .75, gap(socks) * .34);
    const connect = (c, hit) => {
      hit.classList.add('done'); c.plug.classList.add('done');
      c.sock = hit; glide(c, lc(hit), 90, (t) => t, () => { c.sag = 0; draw(c); live.splice(live.indexOf(c), 1); fixed.push(c); });
      hit.animate([{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], SP.pop);
      const sc = center(hit); ctx.S.plug(); ctx.haptic(15); ctx.spark(sc.x, sc.y, 10);
      if (--left === 0) { won = true; ctx.win(sc.x, sc.y); }
    };
    const sockOk = (k) => { const s = sockOf(k); return s.classList.contains('done') ? null : s; };
    // mientras se arrastra: si la punta llega a su zócalo, entra
    const follow = (c) => {
      const s = sockOk(c.plug.dataset.k);
      if (s) { const q = lc(s); if (Math.hypot(q[0] - c.b[0], q[1] - c.b[1]) < snapR()) connect(c, s); }
    };
    const end = (c) => {
      const k = c.plug.dataset.k;
      const hit = near(socks.filter((s) => !s.classList.contains('done')), c.b, catchR());
      if (hit && hit.dataset.k === k) connect(c, hit);
      else { // se suelta: el cable vuelve al enchufe
        glide(c, c.a, 200, (t) => 1 - (1 - t) ** 3, () => { live.splice(live.indexOf(c), 1); c.o.remove(); c.f.remove(); });
        if (hit) { ctx.S.zap(); ctx.haptic(35); hit.animate([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], { duration: 160, iterations: 2 }); }
        if (!c.plug.classList.contains('done')) c.plug.classList.add('req');
      }
    };
    const mine = (e) => live.find((q) => q.id === e.pointerId && !q.anim);
    const down = (e) => {
      if (won || mine(e)) return;
      const pt = toLocal(cab, e.clientX, e.clientY);
      const plug = near(req.filter((p) => !p.classList.contains('done') && !live.some((q) => q.plug === p)), pt, grabR());
      if (!plug) return;
      e.preventDefault();
      try { cab.setPointerCapture(e.pointerId); } catch { /* nada */ }
      begin(plug, e.pointerId, e.clientX, e.clientY);
    };
    const move = (e) => { const c = mine(e); if (!c) return; c.b = toLocal(cab, e.clientX, e.clientY); follow(c); };
    const up = (e) => { const c = mine(e); if (c) end(c); };
    cab.addEventListener('pointerdown', down); cab.addEventListener('pointermove', move);
    cab.addEventListener('pointerup', up); cab.addEventListener('pointercancel', up);
    const offs = [() => { cab.removeEventListener('pointerdown', down); cab.removeEventListener('pointermove', move); cab.removeEventListener('pointerup', up); cab.removeEventListener('pointercancel', up); }];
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
