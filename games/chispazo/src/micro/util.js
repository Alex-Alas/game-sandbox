// Utilidades de los microjuegos.
// Un microjuego es { id, name, verb, dur, build(pb), start(pb, ctx) → { update?(dt), auto?(dt, f), stop() }, winOnTimeout? }.
// build dibuja el panel en reposo; start lo arma para jugar y devuelve cómo actualizarlo, jugarlo solo (auto) y pararlo.
// ctx: { level, multi, S (sonidos), haptic(ms), spark(x, y, n), win(x, y), fail(x, y, texto) } con x, y en pantalla.
// f (piloto automático): el dedo fantasma { at(x, y), press(on), tap() }.

/** Arrastre con captura de puntero (sigue aunque el dedo salga del control). Devuelve la función que lo quita. */
export function drag(el, { down, move, up }) {
  let id = null;
  const d = (e) => { if (id !== null) return; id = e.pointerId; try { el.setPointerCapture(id); } catch { /* ya no está */ } e.preventDefault(); down?.(e); };
  const m = (e) => { if (e.pointerId === id) move?.(e); };
  const u = (e) => { if (e.pointerId !== id) return; id = null; up?.(e); };
  el.addEventListener('pointerdown', d); el.addEventListener('pointermove', m);
  el.addEventListener('pointerup', u); el.addEventListener('pointercancel', u);
  return () => { el.removeEventListener('pointerdown', d); el.removeEventListener('pointermove', m); el.removeEventListener('pointerup', u); el.removeEventListener('pointercancel', u); };
}
/** Centro en pantalla (tiene en cuenta el zoom del panel). */
export function center(el) { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r }; }
/** Pasa un punto de pantalla a píxeles de diseño del elemento (sin el zoom del panel). */
export function toLocal(el, x, y) { const r = el.getBoundingClientRect(), k = el.offsetWidth / (r.width || 1); return [(x - r.left) * k, (y - r.top) * k]; }
/** Ángulo del puntero alrededor de un centro, en grados, 0 arriba y creciendo en el sentido del reloj. */
export const ptrAngle = (c, e) => Math.atan2(e.clientX - c.x, -(e.clientY - c.y)) * 180 / Math.PI;
export const angDiff = (a, b) => ((a - b) % 360 + 540) % 360 - 180;
export const R = (a, b) => a + Math.random() * (b - a);
export function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
export const polar = (deg, r) => [Math.sin(deg * Math.PI / 180) * r, -Math.cos(deg * Math.PI / 180) * r];
/** Tiempo de reacción del piloto automático antes de empezar a jugar un panel. */
export const reaction = () => -R(.25, .45);
