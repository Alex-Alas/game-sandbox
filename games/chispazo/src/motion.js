// Movimiento: resortes simulados convertidos a curvas linear() para la Web Animations API y transiciones CSS.
// Un resorte es { easing, duration }; se usan como opciones de el.animate(kf, { ...SP.pop }).

const SUP = typeof CSS !== 'undefined' && CSS.supports?.('animation-timing-function', 'linear(0, 0.5 50%, 1)');
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Oscilador amortiguado de 0 a 1 (rigidez k, amortiguación c, masa m), muestreado hasta quedar quieto. */
export function spring(k = 300, c = 20, m = 1) {
  let x = 0, v = 0, t = 0, still = 0;
  const dt = 1 / 240, pts = [0];
  while (t < 2.5) {
    const a = (-k * (x - 1) - c * v) / m;
    v += a * dt; x += v * dt; t += dt;
    pts.push(x);
    if (Math.abs(x - 1) < 0.0015 && Math.abs(v) < 0.02) { if (++still > 10) break; } else still = 0;
  }
  const N = Math.min(64, pts.length - 1), s = [];
  for (let i = 0; i <= N; i++) s.push(+pts[Math.round(i / N * (pts.length - 1))].toFixed(4));
  s[0] = 0; s[N] = 1;
  return { easing: SUP ? `linear(${s.join(', ')})` : 'cubic-bezier(.3, 1.45, .5, 1)', duration: Math.round(t * 1000) };
}

export const SP = {
  snap: spring(520, 34),   // llega rápido, sin rebote visible (zoom de cámara)
  pop: spring(420, 17),    // rebote corto (botones, sellos)
  wob: spring(320, 9),     // gelatina (stickers, gritos)
  soft: spring(170, 21),   // lento y suave (regresos)
  bounce: spring(260, 12),
};
export const EASE = { out: 'cubic-bezier(.16, 1, .3, 1)', in: 'cubic-bezier(.7, 0, .84, 0)', io: 'cubic-bezier(.65, 0, .35, 1)' };

/** Pasa los resortes a variables CSS, así las transiciones de los controles rebotan igual que las animaciones. */
export function springVars(root = document.documentElement) {
  root.style.setProperty('--sp-pop', SP.pop.easing); root.style.setProperty('--sp-pop-d', SP.pop.duration + 'ms');
  root.style.setProperty('--sp-soft', SP.soft.easing); root.style.setProperty('--sp-soft-d', SP.soft.duration + 'ms');
}

/** Golpecito de escala: crece a `s` y vuelve con resorte. */
export function pop(el, s = 1.14, sp = SP.pop) {
  if (!el) return null;
  return el.animate([{ transform: `scale(${s})` }, { transform: 'scale(1)' }], { ...sp, composite: 'add' });
}
/** Aplasta al tocar (squash) y suelta con rebote. */
export function squash(el, sx = 1.12, sy = .82) {
  if (!el) return null;
  return el.animate([{ transform: `scale(${sx}, ${sy})` }, { transform: 'scale(1)' }], { ...SP.wob, composite: 'add' });
}
/** Sacudón que se apaga (traslación + un poco de giro). */
export function shake(el, mag = 9, dur = 340) {
  if (!el || reduced) return null;
  const kf = [], n = 9;
  for (let i = 0; i <= n; i++) {
    const f = (1 - i / n) ** 1.4;
    kf.push({ transform: i === n ? 'none' : `translate(${(Math.random() * 2 - 1) * mag * f}px, ${(Math.random() * 2 - 1) * mag * f}px) rotate(${(Math.random() * 2 - 1) * f * .7}deg)` });
  }
  return el.animate(kf, { duration: dur, easing: 'linear', composite: 'add' });
}
/** Desfase escalonado: delay(i) para entradas en ola. */
export const stagger = (i, step = 45, base = 0) => base + i * step;

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
