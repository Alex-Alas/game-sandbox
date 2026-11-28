// Sensores del teléfono: inclinación (deviceorientation) y orientación de la pantalla.
// En iPhone el permiso se pide dentro de un toque (JUGAR); sin sensor, los retos usan el dedo.
export const tilt = { x: 0, y: 0, last: -1e9 };

/** ¿Llegó una lectura del giroscopio hace poco? */
export const hasTilt = () => performance.now() - tilt.last < 600;
export const landscape = () => matchMedia('(orientation: landscape)').matches;

function onOrient(e) {
  if (e.beta == null || e.gamma == null) return;
  // beta: adelante/atrás, gamma: izquierda/derecha, en el marco del teléfono parado; se rota al marco de la pantalla
  const ang = (screen.orientation?.angle ?? window.orientation ?? 0) | 0;
  const b = e.beta, g = e.gamma;
  let x = g, y = b;
  if (ang === 90) { x = b; y = -g; } else if (ang === -90 || ang === 270) { x = -b; y = g; } else if (ang === 180) { x = -g; y = -b; }
  tilt.x = x; tilt.y = y; tilt.last = performance.now();
}

let listening = false;
export async function askMotion() {
  try {
    const DOE = window.DeviceOrientationEvent;
    if (DOE && typeof DOE.requestPermission === 'function') {
      const r = await DOE.requestPermission();
      if (r !== 'granted') return false;
    }
  } catch { return false; }
  if (!listening) { addEventListener('deviceorientation', onOrient); listening = true; }
  return true;
}
