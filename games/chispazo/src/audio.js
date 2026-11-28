// Sonido procedural (Web Audio, sin archivos). Cada acción de un control suena: clics de detente, golpes, zumbidos.
let ac = null, out = null, noiseBuf = null;
export const audio = { on: true };
try { audio.on = localStorage.getItem('chispazo.sound') !== '0'; } catch { /* sin almacenamiento */ }

export function unlock() {
  if (!ac) {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 4;
      const g = ac.createGain(); g.gain.value = .7; out.connect(g); g.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch { ac = null; }
  }
  if (ac?.state === 'suspended') ac.resume();
}
export function setSound(on) { audio.on = on; try { localStorage.setItem('chispazo.sound', on ? '1' : '0'); } catch { /* nada */ } }
const ok = () => ac && audio.on && ac.state === 'running';

function tone(f, t, dur, { type = 'sine', vol = .25, f2 = null, att = .004 } = {}) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .02);
}
function noise(t, dur, { vol = .2, f = 2000, f2 = null, q = 1, type = 'bandpass' } = {}) {
  const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
  s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
}
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const note = (i, base = 523.25) => base * 2 ** (PENTA[Math.min(PENTA.length - 1, i)] / 12);

export const S = {
  /** clic de control (p = tono relativo) */
  click(p = 1) { if (!ok()) return; const t = ac.currentTime; noise(t, .03, { vol: .3, f: 3200 * p, q: 3 }); tone(900 * p, t, .05, { type: 'triangle', vol: .12 }); },
  /** detente de perilla o deslizador */
  detent(p = 1) { if (!ok()) return; const t = ac.currentTime; noise(t, .015, { vol: .18, f: 5200 * p, q: 6 }); },
  /** tecla del panel con nota */
  key(i) { if (!ok()) return; const t = ac.currentTime; tone(note(i, 392), t, .22, { type: 'triangle', vol: .2 }); tone(note(i, 392) * 2, t, .1, { vol: .05 }); },
  /** golpe de botón grande, sube con el progreso */
  thump(k = 0) { if (!ok()) return; const t = ac.currentTime; tone(150 + k * 60, t, .12, { type: 'sine', vol: .45, f2: 60 }); noise(t, .04, { vol: .2, f: 1800, q: 1 }); tone(note(k, 330), t, .09, { type: 'square', vol: .05 }); },
  /** cable que entra en su enchufe */
  plug() { if (!ok()) return; const t = ac.currentTime; noise(t, .05, { vol: .35, f: 2600, q: 2 }); tone(1400, t + .02, .12, { type: 'square', vol: .06, f2: 2100 }); },
  zap() { if (!ok()) return; const t = ac.currentTime; tone(220, t, .18, { type: 'sawtooth', vol: .12, f2: 90 }); noise(t, .14, { vol: .15, f: 900, f2: 300, q: 4 }); },
  /** zoom de cámara hacia el panel */
  whoosh(up = true) { if (!ok()) return; const t = ac.currentTime; noise(t, .28, { vol: .22, f: up ? 500 : 2600, f2: up ? 2800 : 400, q: .8 }); },
  /** la orden aparece */
  slam() { if (!ok()) return; const t = ac.currentTime; tone(120, t, .25, { vol: .5, f2: 45 }); noise(t, .08, { vol: .25, f: 800, q: .7, type: 'lowpass' }); },
  win(combo = 0) {
    if (!ok()) return; const t = ac.currentTime, b = Math.min(combo, 5);
    tone(note(b + 2), t, .14, { type: 'triangle', vol: .22 }); tone(note(b + 4), t + .07, .2, { type: 'triangle', vol: .22 });
    tone(note(b + 6) * 2, t + .12, .25, { vol: .06 }); noise(t + .05, .2, { vol: .08, f: 9000, q: 2 });
  },
  fail() { if (!ok()) return; const t = ac.currentTime; tone(160, t, .32, { type: 'sawtooth', vol: .2, f2: 70 }); tone(110, t, .34, { type: 'square', vol: .08, f2: 55 }); noise(t, .2, { vol: .2, f: 500, q: .6, type: 'lowpass' }); },
  tick(k = 1) { if (!ok()) return; const t = ac.currentTime; tone(1600 + k * 300, t, .04, { type: 'square', vol: .05 }); },
  /** el chispazo: subida de ruido + acorde + golpe */
  activation(m = 2) {
    if (!ok()) return; const t = ac.currentTime;
    noise(t, .5, { vol: .25, f: 300, f2: 6000, q: 1.2 });
    [0, 4, 7, 12].forEach((s, i) => tone(261.6 * 2 ** ((s + Math.min(m, 8)) / 12), t + .45 + i * .05, .7, { type: 'triangle', vol: .14 }));
    tone(90, t + .45, .6, { vol: .6, f2: 35 }); noise(t + .45, .4, { vol: .2, f: 6000, q: .5, type: 'highpass' });
  },
  flip(i = 0) { if (!ok()) return; const t = ac.currentTime; noise(t, .06, { vol: .14, f: 1500 + i * 220, q: 4 }); },
  heart() { if (!ok()) return; const t = ac.currentTime; tone(70, t, .14, { vol: .35, f2: 45 }); tone(64, t + .16, .16, { vol: .28, f2: 40 }); },
  over() { if (!ok()) return; const t = ac.currentTime; tone(330, t, 1.1, { type: 'sawtooth', vol: .12, f2: 40 }); noise(t, .9, { vol: .16, f: 2000, f2: 120, q: .6, type: 'lowpass' }); },
};

export function haptic(ms = 10) { try { navigator.vibrate?.(ms); } catch { /* sin vibración */ } }
