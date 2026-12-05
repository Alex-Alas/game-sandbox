// Sonido procedural con Web Audio (sin archivos) a partir de los eventos de la sim. Lo justo para la prueba en gris:
// cada verbo (de las dos clases) y cada aviso con su sonido; el arte sonoro de verdad llega en F5.
import type { Ev } from './sim/state.ts';
import { ui } from './settings.ts';

let ac: AudioContext | null = null, bus: GainNode | null = null, noiseBuf: AudioBuffer | null = null;
const last: Record<string, number> = {};

export function unlock() {
  if (ac) { if (ac.state === 'suspended') void ac.resume(); return; }
  try { ac = new AudioContext(); } catch { return; }
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -14, comp.ratio.value = 4;
  bus = ac.createGain(), bus.gain.value = 0.8;
  bus.connect(comp).connect(ac.destination);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
}
function ok(k: string, gap: number) {
  if (!ac || !ui.SOUND) return false;
  const t = ac.currentTime;
  if ((last[k] ?? -1) > t - gap) return false;
  last[k] = t;
  return true;
}
function noise(dur: number, f0: number, f1: number, vol: number, type: BiquadFilterType = 'lowpass', q = 0.8, delay = 0) {
  if (!ac || !noiseBuf || !bus) return;
  const t = ac.currentTime + delay, src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = noiseBuf, src.loop = true;
  f.type = type, f.Q.value = q;
  f.frequency.setValueAtTime(f0, t), f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  g.gain.setValueAtTime(vol, t), g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f).connect(g).connect(bus);
  src.start(t, Math.random() * 0.5), src.stop(t + dur + 0.05);
}
function tone(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, delay = 0) {
  if (!ac || !bus) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t), o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t), g.gain.exponentialRampToValueAtTime(vol, t + 0.008), g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bus);
  o.start(t), o.stop(t + dur + 0.05);
}
const arp = (notes: number[], step: number, type: OscillatorType = 'triangle', vol = 0.18, dur = 0.25) =>
  notes.forEach((f, i) => tone(type, f, f, dur, vol, i * step));

export function play(evs: Ev[]) {
  if (!ac || !ui.SOUND) return;
  for (const e of evs) {
    switch (e.k) {
      case 'swing': if (!ok('swing', 0.03)) break;
        if (e.cls === 'caballo') noise(e.combo === 3 ? 0.18 : 0.08, 4200, 1400, e.combo === 3 ? 0.32 : 0.18, 'bandpass', 2); // zarpazo: más corto y agudo
        else noise(e.combo === 2 ? 0.2 : 0.12, 3000, 900, e.combo === 2 ? 0.35 : 0.22, 'bandpass', 1.2);
        break;
      // El Caballo y las contras
      case 'jump': noise(0.22, 500, 2600, 0.2, 'bandpass', 1.5); tone('sine', 220, 440, 0.2, 0.08); break;
      case 'land': if (e.void) tone('triangle', 330, 196, 0.2, 0.1); else { tone('sine', 120, 40, 0.2, 0.45); noise(0.15, 900, 120, 0.3); } break;
      case 'cut': tone('triangle', 1318, 1318, 0.3, 0.22); tone('sawtooth', 659, 330, 0.2, 0.1); noise(0.15, 7000, 2500, 0.25, 'highpass'); break;
      case 'thorns': tone('square', 2400, 1800, 0.08, 0.1); noise(0.1, 5000, 3000, 0.25, 'highpass'); break;
      case 'blink': tone('sine', 880, 1760, 0.25, 0.12); tone('sine', 1320, 2640, 0.2, 0.06, 0.05); break;
      case 'slip': tone('square', 260, 180, 0.12, 0.1); break;
      case 'grabStart': if (ok('grab', 0.05)) noise(0.08, 900, 400, 0.15); break;
      case 'grab': tone('sine', 300, 500, 0.12, 0.15); break;
      case 'throw': noise(0.2, 600, 2200, 0.22, 'bandpass', 1.5); break;
      case 'impact': tone('sine', 100, 35, 0.35, 0.6); noise(0.3, 1800, 100, 0.5); break;
      case 'slam': tone('sine', 140, 50, 0.2, 0.4); noise(0.2, 1200, 150, 0.35); break;
      case 'rip': tone('sine', 110, 35, 0.4, 0.55); noise(0.3, 2500, 100, 0.45); tone('triangle', e.chain ? 1318 : 988, e.chain ? 1318 : 988, 0.3, 0.14, 0.06); break;
      case 'tear': tone('sawtooth', 160, 80, 0.25, 0.15); noise(0.25, 2500, 400, 0.3, 'bandpass', 1); break;
      case 'flip': tone('square', 500, 900, 0.12, 0.1); noise(0.15, 1500, 400, 0.25); break;
      case 'frenzy': tone('sawtooth', 90, 70, 0.6, 0.3); tone('sawtooth', 136, 100, 0.6, 0.2); noise(0.5, 400, 1600, 0.35, 'bandpass', 1); break;
      case 'frenzyReady': arp([392, 523, 659], 0.05, 'sawtooth', 0.08, 0.25); break;
      case 'swat': if (ok('swat', 0.05)) tone('triangle', 1400, 900, 0.1, 0.12); break;
      // Las contras del Alfil
      case 'feint': tone('triangle', 520, 700, 0.08, 0.08); noise(0.08, 2500, 1200, 0.12, 'bandpass', 2); break;
      case 'fooled': tone('square', 300, 150, 0.2, 0.12); break;
      case 'chain': tone('sawtooth', 140, 90, 0.25, 0.18); noise(0.2, 1200, 300, 0.25); break;
      case 'swatted': if (ok('swatted', 0.04)) tone('square', 1500, 1100, 0.06, 0.08); break;
      case 'anchored': tone('square', 160, 150, 0.15, 0.12); tone('square', 120, 110, 0.18, 0.12, 0.08); break;
      case 'hit': if (ok('hit', 0.02)) { tone('sine', 180, 60, 0.12, 0.45); noise(0.08, 1800, 300, 0.3); } break;
      case 'clang': if (ok('clang', 0.05)) { tone('square', 1300, 1200, 0.18, 0.08); tone('triangle', 1950, 1900, 0.25, 0.08); } break;
      case 'parry': tone('triangle', 1568, 1568, 0.35, 0.3); tone('sine', 2349, 2349, 0.5, 0.15, 0.03); noise(0.12, 6000, 2000, 0.25, 'highpass'); break;
      case 'block': tone('square', 420, 300, 0.1, 0.12); noise(0.1, 1200, 300, 0.25); break;
      // El Alfil: tiempo lento, contras, DESPEJE y JAQUE
      case 'bt': if (e.on) { tone('sine', 420, 140, 0.45, 0.12); noise(0.4, 1800, 300, 0.12, 'lowpass'); } else tone('sine', 160, 380, 0.25, 0.08); break;
      case 'qte': tone('sine', 2093, 2093, 0.6, 0.1); tone('triangle', 1046, 1046, 0.6, 0.06); break;
      case 'counter':
        if (e.kind === 'clavada') { tone('sine', 140, 45, 0.3, 0.5); noise(0.15, 5000, 1500, 0.3, 'highpass'); }
        else if (e.kind === 'desvio') { noise(0.25, 600, 2600, 0.25, 'bandpass', 1.5); tone('triangle', 784, 1175, 0.2, 0.12); }
        else { tone('sine', 160, 60, 0.15, 0.35); noise(0.08, 2000, 400, 0.2); }
        break;
      case 'diag': noise(0.18, 900, 4200, 0.22, 'bandpass', 1.8); break;
      case 'diagCut': tone('triangle', 1318, 1318, 0.25, 0.18); noise(0.15, 7000, 2500, 0.25, 'highpass'); break;
      case 'parryMiss': tone('triangle', 330, 260, 0.12, 0.06); break;
      case 'shoveStart': noise(0.1, 300, 900, 0.12, 'bandpass', 1); break;
      case 'shove': tone('sine', 110, 45, 0.3, 0.45); noise(0.3, 1400, 120, 0.4); break;
      case 'interrupt': if (ok('interrupt', 0.04)) { tone('square', 880, 660, 0.12, 0.1); tone('triangle', 1318, 1318, 0.2, 0.1, 0.04); } break;
      case 'fizz': if (ok('fizz', 0.04)) noise(0.12, 5000, 1500, 0.15, 'highpass'); break;
      case 'jaque': arp([392, 523, 659, 784], 0.04, 'sawtooth', 0.1, 0.3); noise(0.4, 600, 3000, 0.2, 'bandpass', 1.5); break;
      case 'jaqueHit': tone('sine', e.last ? 90 : 130, 35, e.last ? 0.5 : 0.25, 0.5); noise(0.2, 3000, 300, 0.35); tone('triangle', e.last ? 1568 : 988 + 110 * (e.i as number), e.last ? 1568 : 988, 0.2, 0.12); break;
      case 'hurt': tone('sawtooth', 220, 70, 0.25, 0.25); noise(0.2, 900, 120, 0.4); break;
      case 'kill': if (ok('kill', 0.03)) { noise(0.25, 1400, 80, 0.4); tone('sine', 140, 40, 0.25, 0.4); } break;
      case 'roto': tone('triangle', 660, 990, 0.15, 0.18); break;
      case 'takeStart': noise(0.12, 500, 2500, 0.2, 'bandpass', 2); break;
      case 'takedown': tone('sine', 110, 35, 0.4, 0.6); noise(0.3, 2000, 100, 0.45); tone('triangle', e.chain ? 1318 : 988, e.chain ? 1318 : 988, 0.3, 0.14, 0.06); break;
      case 'boom': if (ok('boom', 0.04)) { noise(0.5, 1500, 50, 0.6); tone('sine', 90, 30, 0.4, 0.5); } break;
      case 'shell': if (ok('shell', 0.1)) tone('square', 300, 900, 0.18, 0.06); break;
      case 'shot': if (ok('shot', 0.06)) tone('square', 900, 300, 0.12, 0.08); break;
      case 'reflect': tone('triangle', 1760, 2637, 0.2, 0.2); break;
      case 'spawn': if (ok('spawn', 0.08)) { tone('square', 140, 120, 0.06, 0.12); noise(0.05, 2500, 800, 0.15); } break;
      case 'jugada': if (ok('jugada', 0.3)) { tone('square', 180, 170, 0.05, 0.15); tone('square', 140, 130, 0.06, 0.15, 0.09); } break;
      case 'bloom': noise(0.5, 300, 1600, 0.3, 'bandpass', 3); tone('sawtooth', 110, 165, 0.5, 0.12); break;
      case 'harden': tone('square', 200, 150, 0.2, 0.12); tone('square', 300, 225, 0.2, 0.08, 0.05); break;
      case 'calma': arp([784, 988, 1175, 1568], 0.05, 'sine', 0.14, 0.4); break;
      case 'blunder': arp([392, 370, 349], 0.12, 'square', 0.12, 0.2); arp([784, 988, 1175], 0.07, 'triangle', 0.16, 0.3); break;
      case 'capture': arp([523, 659, 784, 1046, 1318], 0.06, 'triangle', 0.2, 0.35); break;
      case 'promo': arp([523, 659, 784, 1046, 784, 1046, 1318, 1568], 0.06, 'triangle', 0.2, 0.4); noise(0.6, 4000, 9000, 0.12, 'highpass'); break;
      case 'crownPick': tone('triangle', 1318, 1760, 0.2, 0.15); break;
      case 'crownDrop': case 'crownLost': case 'escape': tone('triangle', 660, 330, 0.35, 0.15); break;
      case 'clear': arp([523, 659, 784, 1046], 0.1, 'triangle', 0.2, 0.6); break;
      case 'dead': tone('sawtooth', 300, 40, 1.2, 0.25); noise(0.8, 800, 60, 0.3); break;
      // F3: el nivel 1, el enroque y la Dama
      case 'shield': if (ok('shield', 0.06)) { tone('square', 700, 650, 0.12, 0.1); tone('triangle', 1050, 1000, 0.16, 0.06); } break;
      case 'grabbed': tone('sawtooth', 180, 90, 0.35, 0.2); noise(0.25, 700, 200, 0.3, 'bandpass', 1); break;
      case 'coal': if (ok('coal', 0.1)) noise(0.2, 400, 1400, 0.15, 'bandpass', 2); break;
      case 'fire': if (ok('fire', 0.1)) noise(0.4, 800, 300, 0.22, 'lowpass'); break;
      case 'burn': if (ok('burn', 0.3)) noise(0.12, 3000, 1500, 0.08, 'highpass'); break;
      case 'douse': noise(0.3, 4000, 600, 0.15, 'highpass'); break;
      case 'drum': tone('sine', 90, 60, 0.18, 0.45); tone('sine', 90, 60, 0.18, 0.4, 0.16); tone('sine', 110, 70, 0.22, 0.5, 0.32); break;
      case 'elite': tone('triangle', 330, 440, 0.25, 0.1); break;
      case 'enroqueGot': arp([392, 523, 784, 1046], 0.07, 'triangle', 0.2, 0.35); break;
      case 'castle': arp([1046, 784, 523], 0.06, 'triangle', 0.18, 0.35); tone('sine', 220, 440, 0.5, 0.2); break;
      case 'phase': tone('sawtooth', 110, 55, 0.8, 0.3); arp([294, 277, 262], 0.15, 'square', 0.2, 0.18); break;
      case 'slamDama': tone('sine', 80, 30, 0.4, 0.6); noise(0.35, 1500, 80, 0.5); break;
      case 'resign': arp([523, 659, 784, 1046, 1318, 1568], 0.08, 'triangle', 0.3, 0.45); noise(0.8, 4000, 9000, 0.12, 'highpass'); break;
    }
  }
}
