// Pantalla completa: botón fijo arriba a la derecha en todas las pantallas. En táctil se pide sola al tocar JUGAR.
// Sin API (iPhone) o si el navegador la niega (un iframe), avisa con un toast cómo jugar sin barras.
const root = document.documentElement;
const supported = () => !!(root.requestFullscreen || root.webkitRequestFullscreen) && document.fullscreenEnabled !== false;
const isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
const standalone = () => matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone === true;

export async function enterFs() {
  if (isFs() || !supported()) return false;
  try { if (root.requestFullscreen) await root.requestFullscreen({ navigationUI: 'hide' }); else await root.webkitRequestFullscreen(); return true; } catch { return false; }
}
export const autoFs = () => { if (matchMedia('(pointer: coarse)').matches && !standalone()) enterFs(); };

const svg = (d) => `<svg viewBox="0 0 20 20" aria-hidden="true">${d}</svg>`;
const ENTER = svg('<path d="M3 8V3h5M12 3h5v5M17 12v5h-5M8 17H3v-5"/>'), EXIT = svg('<path d="M8 3v5H3M17 8h-5V3M12 17v-5h5M3 12h5v5"/>');

export function initFullscreen(btn, toast) {
  const sync = () => {
    btn.innerHTML = isFs() ? EXIT : ENTER;
    btn.ariaLabel = btn.title = isFs() ? 'Salir de pantalla completa' : 'Pantalla completa';
    btn.hidden = standalone() && !isFs(); // abierta desde la pantalla de inicio ya no tiene barras
  };
  btn.addEventListener('click', async () => {
    if (isFs()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
    if (!supported() || !(await enterFs())) toast('Aquí no se puede. En iPhone: Compartir → «Agregar a inicio» y ábrelo desde ahí, sin barras.');
  });
  document.addEventListener('fullscreenchange', sync);
  document.addEventListener('webkitfullscreenchange', sync);
  sync();
}
