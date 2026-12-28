// Teclado, ratón, mando y táctil → { x, z, …acciones } en direcciones del mundo. En el HTML: #lienzo, #palanca con un <i> y botones [data-accion].
const TECLAS = { KeyJ: 'tajo', KeyX: 'tajo', KeyK: 'muerde', KeyC: 'muerde', Space: 'dash', ShiftLeft: 'dash', KeyL: 'dash' }, MANDO = [[2, 'tajo'], [3, 'muerde'], [0, 'dash'], [1, 'dash'], [5, 'muerde'], [9, 'pausa']];
/** teclas: { código: acción } · mando: [[botón, acción]] · clic: [izquierdo, derecho] · azimut: () => giro de la cámara, así «arriba» es siempre hacia el fondo */
export function creaEntrada(raiz, { teclas = TECLAS, mando = MANDO, clic = ['tajo', 'muerde'], azimut = () => Math.PI / 4 } = {}) {
  const abajo = new Set(), pul = {}, E = { tactil: matchMedia('(pointer:coarse)').matches, activa: false, alAlgo: null }; let jx = 0, jy = 0, dedo = null, cx = 0, cy = 0; const pad = {};
  addEventListener('keydown', (e) => { if (e.repeat) return; abajo.add(e.code); if (teclas[e.code]) pul[teclas[e.code]] = 1; if (E.activa && /^(Arrow|Space)/.test(e.code)) e.preventDefault(); E.alAlgo?.(e.code); });
  addEventListener('keyup', (e) => abajo.delete(e.code)); addEventListener('blur', () => abajo.clear());
  const cv = raiz.querySelector('#lienzo'), base = raiz.querySelector('#palanca'), bola = base.firstElementChild;
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  cv.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') { if (E.activa) pul[clic[+(e.button === 2)]] = 1; return; } if (!E.activa || dedo !== null || e.clientX > innerWidth * .55) return; E.tactil = true; dedo = e.pointerId; cv.setPointerCapture(dedo); cx = e.clientX; cy = e.clientY; jx = jy = 0; base.style.transform = `translate(${cx}px,${cy}px)`; base.classList.add('on'); bola.style.transform = ''; });
  cv.addEventListener('pointermove', (e) => { if (e.pointerId !== dedo) return; let x = e.clientX - cx, y = e.clientY - cy; const r = Math.hypot(x, y), R = 52; if (r > R) { cx += x * (1 - R / r); cy += y * (1 - R / r); base.style.transform = `translate(${cx}px,${cy}px)`; x *= R / r; y *= R / r; } jx = x / R; jy = y / R; bola.style.transform = `translate(${x}px,${y}px)`; });
  const suelta = (e) => { if (e.pointerId === dedo) { dedo = null; jx = jy = 0; base.classList.remove('on'); } }; cv.addEventListener('pointerup', suelta); cv.addEventListener('pointercancel', suelta);
  for (const b of raiz.querySelectorAll('[data-accion]')) b.addEventListener('pointerdown', (e) => { e.preventDefault(); pul[b.dataset.accion] = 1; });
  E.lee = () => { const h = (a, b) => (abajo.has(a) || abajo.has(b) ? 1 : 0); let x = h('KeyD', 'ArrowRight') - h('KeyA', 'ArrowLeft') + jx, y = h('KeyW', 'ArrowUp') - h('KeyS', 'ArrowDown') - jy; let g; try { g = navigator.getGamepads?.()[0]; } catch { /* marco sin permiso de mando */ } if (g) { if (Math.hypot(g.axes[0], g.axes[1]) > .25) { x += g.axes[0]; y -= g.axes[1]; } for (const [i, k] of mando) { const p = g.buttons[i]?.pressed; if (p && !pad[i]) pul[k] = 1; pad[i] = p; } }
    const c = Math.cos(azimut()), s = Math.sin(azimut()), r = { x: x * c - y * s, z: -x * s - y * c, ...pul }; for (const k in pul) delete pul[k]; if (Math.hypot(r.x, r.z) < .18) r.x = r.z = 0; return r; };
  E.limpia = () => { for (const k in pul) delete pul[k]; };
  return E;
}
