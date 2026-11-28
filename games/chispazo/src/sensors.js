// Sensores del teléfono: inclinación (deviceorientation) y orientación de la pantalla.
// En iPhone el permiso se pide dentro de un toque (JUGAR); sin sensor, los retos usan el dedo.
export const tilt = { x: 0, y: 0, ang: 0, last: -1e9, roll: 0, mag: 0 };
// roll: giro del teléfono sobre su pantalla según la gravedad, en grados en el marco del aparato (0 = parado, ±90 = de
// costado), sin importar hacia dónde haya girado la interfaz. mag: cuánto de la gravedad cae en el plano de la pantalla
// (0 = acostado sobre la mesa, 1 = vertical): con poco, el roll no significa nada.

/** ¿Llegó una lectura del giroscopio hace poco? */
export const hasTilt = () => performance.now() - tilt.last < 600;
export const landscape = () => matchMedia('(orientation: landscape)').matches;

const D = Math.PI / 180;
function onOrient(e) {
  if (e.beta == null || e.gamma == null) return;
  // Se pasa a la gravedad en el marco del teléfono (sin ángulos de Euler): beta y gamma se enredan y saltan
  // cuando el teléfono está acostado y medio parado (gamma llega a ±90), y ahí la bolita salía disparada.
  const b = e.beta * D, g = e.gamma * D;
  const gx = Math.cos(b) * Math.sin(g), gy = -Math.sin(b); // inclinación a la derecha / hacia arriba del teléfono parado
  tilt.roll = Math.atan2(gx, -gy) / D; tilt.mag = Math.hypot(gx, gy);
  // se rota al marco de la pantalla
  const ang = (screen.orientation?.angle ?? window.orientation ?? 0) | 0;
  let x = gx, y = -gy;
  if (ang === 90) { x = -gy; y = -gx; } else if (ang === -90 || ang === 270) { x = gy; y = gx; } else if (ang === 180) { x = -gx; y = gy; }
  // en «grados» aproximados, como antes (sin ≈ ángulo para inclinaciones chicas)
  tilt.x = Math.asin(Math.max(-1, Math.min(1, x))) / D; tilt.y = Math.asin(Math.max(-1, Math.min(1, y))) / D;
  tilt.ang = ang; tilt.last = performance.now();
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
