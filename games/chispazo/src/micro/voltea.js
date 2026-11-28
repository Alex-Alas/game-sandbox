// ORIENTACIÓN · ¡VOLTEA!: girar el teléfono un cuarto de vuelta (parado ↔ de costado).
// Se mide con la gravedad (sensors.js → tilt.roll), no esperando a que la pantalla rote: rotar la interfaz reacomoda
// todo el tablero en medio de la partida. Mientras el panel corre, la orientación se traba donde se pueda (Android en
// pantalla completa) y se suelta un rato después de resolverlo, cuando ya se volvió a enderezar.
// Sin sensor (compu, permiso negado): se gira el teléfono dibujado con el dedo o se gira la pantalla de verdad.
import { landscape, tilt, hasTilt } from '../sensors.js';
import { after } from '../motion.js';
import { drag, center, ptrAngle, angDiff, polar, reaction } from './util.js';

const SIDE = .8, UP = .8, MAG = .55; // |sin roll| de costado, |cos roll| parado, gravedad mínima en el plano
const side = (r) => Math.abs(Math.sin(r * Math.PI / 180));
const upright = (r) => Math.abs(Math.cos(r * Math.PI / 180));

let unlockT = null;
function lockOrientation() {
  const o = screen.orientation;
  if (unlockT) { unlockT.left = 1e9; unlockT = null; }
  if (!o?.lock || !document.fullscreenElement) return;
  o.lock(o.type).catch(() => { /* no se puede trabar aquí */ });
}
function unlockLater() { unlockT = after(1600, () => { unlockT = null; try { screen.orientation?.unlock?.(); } catch { /* nada */ } }); }

export default {
  id: 'voltea', name: 'ORIENTACIÓN', verb: '¡VOLTEA!', dur: 5.4,
  build(pb) {
    pb.innerHTML = `<div class="mg rot"><svg viewBox="-50 -50 100 100" aria-hidden="true"><path class="arc" d="M-30,-31 A43,43 0 0 1 30,-31"/><path class="tip" d="M27,-38 L32,-30 L23,-27"/></svg><div class="phone"></div></div>`;
  },
  start(pb, ctx) {
    this.build(pb);
    const rot = pb.querySelector('.rot'), phone = rot.querySelector('.phone');
    const was = landscape();
    // de qué lado arranca: por la gravedad si el teléfono no está sobre la mesa; si no, por cómo está la pantalla
    const grav = hasTilt() && tilt.mag >= MAG;
    const from = grav ? (side(tilt.roll) > upright(tilt.roll) ? 'side' : 'up') : was ? 'side' : 'up';
    const r0 = grav ? tilt.roll : from === 'up' ? 0 : 90 * (Math.sign(tilt.roll) || 1);
    if (hasTilt()) lockOrientation();
    let a = 0, prev = null, won = false;
    const win = () => { if (won) return; won = true; phone.style.rotate = (Math.sign(a) || 1) * 90 + 'deg'; ctx.S.click(.6); const c = center(rot); ctx.win(c.x, c.y); };
    const onResize = () => { if (!hasTilt() && landscape() !== was) win(); }; // sin sensor: girar la pantalla de verdad
    addEventListener('resize', onResize);
    const turn = (d) => {
      a += d; phone.style.rotate = a + 'deg';
      if (Math.abs(a) >= 80) win();
    };
    const off = drag(rot, {
      down(e) { prev = ptrAngle(center(rot), e); rot.classList.add('drag'); },
      move(e) { if (prev == null) return; const p = ptrAngle(center(rot), e); turn(angDiff(p, prev)); prev = p; },
      up() { prev = null; if (!won) { a = 0; phone.style.rotate = '0deg'; rot.classList.remove('drag'); } },
    });
    let bt = reaction(), bot = false;
    return {
      update() {
        if (won || bot || prev != null || !hasTilt()) return;
        if (tilt.mag < MAG) return;
        // el dibujo acompaña el giro real (solo escribe si cambió de verdad)
        const d = Math.max(-90, Math.min(90, angDiff(tilt.roll, r0)));
        if (Math.abs(d - a) > 1.5) { a = d; phone.style.rotate = a.toFixed(0) + 'deg'; rot.classList.toggle('drag', Math.abs(a) > 8); }
        if (from === 'up' ? side(tilt.roll) > SIDE : upright(tilt.roll) > UP) win();
      },
      auto(dt, f) {
        const c = center(rot), [px, py] = polar(a - 20, c.r.width * .3);
        f.at(c.x + px, c.y + py);
        bot = true;
        if ((bt += dt) < 0 || won) return;
        rot.classList.add('drag'); f.press(true); turn(220 * dt);
      },
      stop() { off(); removeEventListener('resize', onResize); unlockLater(); },
    };
  },
};
