// Sonido procedural con Web Audio (sin archivos) a partir de los eventos de la sim. Lo justo para la prueba en gris:
// cada verbo y cada aviso con su sonido; el arte sonoro de verdad llega en F5.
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
      case 'swing': if (ok('swing', 0.03)) noise(e.combo === 2 ? 0.2 : 0.12, 3000, 900, e.combo === 2 ? 0.35 : 0.22, 'bandpass', 1.2); break;
      case 'hit': if (ok('hit', 0.02)) { tone('sine', 180, 60, 0.12, 0.45); noise(0.08, 1800, 300, 0.3); } break;
      case 'clang': if (ok('clang', 0.05)) { tone('square', 1300, 1200, 0.18, 0.08); tone('triangle', 1950, 1900, 0.25, 0.08); } break;
      case 'parry': tone('triangle', 1568, 1568, 0.35, 0.3); tone('sine', 2349, 2349, 0.5, 0.15, 0.03); noise(0.12, 6000, 2000, 0.25, 'highpass'); break;
      case 'block': tone('square', 420, 300, 0.1, 0.12); noise(0.1, 1200, 300, 0.25); break;
      case 'pdodge': noise(0.3, 400, 3000, 0.25, 'bandpass', 2); tone('sine', 1046, 1568, 0.3, 0.12, 0.05); break;
      case 'dodge': if (ok('dodge', 0.05)) noise(0.16, 700, 2400, 0.16, 'bandpass', 1.5); break;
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
    }
  }
}
