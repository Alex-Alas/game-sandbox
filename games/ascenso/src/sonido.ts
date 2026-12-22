// Todo el sonido, sintetizado: golpes con peso, movimiento, viento, avisos y música por capas. Solo escucha sucesos y estado.
import type { Clave } from './sim/enemigos.ts';
import { Hilandera } from './sim/hilandera.ts';
import type { Partida, Sucedido } from './sim/partida.ts';
import { difAng, dist, lim, type V3 } from './sim/vec.ts';

interface Golpe { v: number; en?: number; pan?: number; dur: number; f: number; a?: number; q?: number; tipo?: OscillatorType; filtro?: BiquadFilterType; ataque?: number }
const ESCALA = [0, 1, 3, 5, 7, 8, 10], BPM = 132, PASO = 60 / BPM / 4, RAIZ = { fragua: 38, viento: 41, temple: 40, filo: 36 }; // re frigio, que se corre con la región
const hz = (n: number): number => 440 * 2 ** ((n - 69) / 12);
const grado = (raiz: number, i: number): number => hz(raiz + ESCALA[((i % 7) + 7) % 7] + 12 * Math.floor(i / 7));

/** Un sonido que no se corta: cada cuadro se le lleva el volumen y el tono. */
interface Bucle { g: GainNode; f: BiquadFilterNode; o?: OscillatorNode }
export class Sonido {
  private c: AudioContext | null = null; private efectos!: GainNode; private musica!: GainNode; private maestro!: GainNode; private ruido!: AudioBuffer; private viento!: { g: GainNode; f: BiquadFilterNode }; private capas: GainNode[] = []; private bucles!: { riel: Bucle; canto: Bucle; agua: Bucle; hilo: Bucle }; /** Tapa los oídos bajo el agua, y abre la música con el rango. */ private tapon!: BiquadFilterNode; private brillo!: BiquadFilterNode; private zumbido!: OscillatorNode[];
  private vols = { volumen: 0.8, musica: 0.7, efectos: 0.9 }; private nota = 0; private tNota = 0; private estados = new Map<number, string>(); private corre = 0; private pan = 0; private aten = 1; private seca = 0; private raiz = 38; private ultimos = new Map<string, number>();

  /** Hace falta un gesto del jugador para que el navegador deje sonar. */
  despertar(): void {
    if (this.c) { void this.c.resume(); return; } const c = new AudioContext(); this.c = c; this.maestro = c.createGain(); const lima = c.createDynamicsCompressor(); lima.threshold.value = -14; lima.ratio.value = 5; lima.attack.value = 0.003; lima.release.value = 0.16; this.tapon = c.createBiquadFilter(); this.tapon.type = 'lowpass'; this.tapon.frequency.value = 20000; this.brillo = c.createBiquadFilter(); this.brillo.type = 'lowpass'; this.brillo.frequency.value = 2600; this.maestro.connect(this.tapon).connect(lima).connect(c.destination);
    this.efectos = c.createGain(); this.musica = c.createGain(); this.efectos.connect(this.maestro); this.musica.connect(this.brillo).connect(this.maestro); this.ruido = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const v = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); v.buffer = this.ruido; v.loop = true; f.type = 'bandpass'; f.frequency.value = 300; f.Q.value = 0.8; g.gain.value = 0; v.connect(f).connect(g).connect(this.efectos); v.start(); this.viento = { g, f };
    const bucle = (tipo: BiquadFilterType, q: number, onda?: OscillatorType): Bucle => { const g = c.createGain(), f = c.createBiquadFilter(); g.gain.value = 0; f.type = tipo; f.Q.value = q; f.frequency.value = 500; f.connect(g).connect(this.efectos); if (onda) { const o = c.createOscillator(); o.type = onda; o.connect(f); o.start(); return { g, f, o }; } const b = c.createBufferSource(); b.buffer = this.ruido; b.loop = true; b.connect(f); b.start(0, Math.random()); return { g, f }; };
    this.bucles = { riel: bucle('bandpass', 7), canto: bucle('bandpass', 5, 'sawtooth'), agua: bucle('lowpass', 0.6), hilo: bucle('lowpass', 3, 'triangle') };
    for (let i = 0; i < 6; i++) { const k = c.createGain(); k.gain.value = 0; k.connect(this.musica); this.capas.push(k); }
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.connect(this.capas[0]); this.zumbido = [0, 0.09, 7.02].map((x, i) => { const o = c.createOscillator(), q = c.createGain(); o.type = i === 2 ? 'triangle' : 'sawtooth'; o.frequency.value = hz(this.raiz + x); q.gain.value = i === 2 ? 0.1 : 0.07; o.connect(q).connect(lp); o.start(); return o; }); this.volumen(this.vols);
  }
  volumen(v: { volumen: number; musica: number; efectos: number }): void { this.vols = { volumen: v.volumen, musica: v.musica, efectos: v.efectos }; if (!this.c) return; const t = this.c.currentTime; this.maestro.gain.setTargetAtTime(v.volumen ** 1.6, t, 0.03); this.musica.gain.setTargetAtTime(v.musica * 0.62, t, 0.03); this.efectos.gain.setTargetAtTime(v.efectos, t, 0.03); }
  /** En menús y pausa la música queda lejos y el viento se calla. */
  callar(): void { if (!this.c) return; const t = this.c.currentTime; this.viento.g.gain.setTargetAtTime(0, t, 0.1); for (const b of Object.values(this.bucles)) b.g.gain.setTargetAtTime(0, t, 0.06); this.tapon.frequency.setTargetAtTime(20000, t, 0.1); this.capas.forEach((k, i) => { k.gain.setTargetAtTime(i ? 0 : 0.35, t, 0.3); }); }

  private salida(g: Golpe, bus: AudioNode): { g: GainNode; t: number } { const c = this.c!, n = c.createGain(), t = c.currentTime + (g.en ?? 0), v = Math.max(0.0002, g.v * this.aten); n.gain.setValueAtTime(0.0001, t); n.gain.exponentialRampToValueAtTime(v, t + (g.ataque ?? 0.003)); n.gain.exponentialRampToValueAtTime(0.0001, t + g.dur); const p = c.createStereoPanner(); p.pan.value = lim(g.pan ?? this.pan, -0.9, 0.9); n.connect(p).connect(bus); return { g: n, t }; }
  private tono(g: Golpe, bus: AudioNode = this.efectos): void { const o = this.c!.createOscillator(), s = this.salida(g, bus); o.type = g.tipo ?? 'sine'; o.frequency.setValueAtTime(g.f, s.t); if (g.a) o.frequency.exponentialRampToValueAtTime(g.a, s.t + g.dur); o.connect(s.g); o.start(s.t); o.stop(s.t + g.dur + 0.02); }
  private soplo(g: Golpe, bus: AudioNode = this.efectos): void { const c = this.c!, o = c.createBufferSource(), f = c.createBiquadFilter(), s = this.salida(g, bus); o.buffer = this.ruido; f.type = g.filtro ?? 'bandpass'; f.Q.value = g.q ?? 1; f.frequency.setValueAtTime(g.f, s.t); if (g.a) f.frequency.exponentialRampToValueAtTime(g.a, s.t + g.dur); o.connect(f).connect(s.g); o.start(s.t, Math.random() * 1.2); o.stop(s.t + g.dur + 0.02); }
  private metal(f: number, v: number, dur: number, en = 0): void { for (const [k, q] of [[1, 1], [2.76, 0.6], [5.4, 0.35], [8.9, 0.2]]) this.tono({ f: f * k, v: v * q, dur: dur / Math.sqrt(k), tipo: 'sine', en }); }
  /** Bronce de verdad: zumbido, tónica, tercera menor, quinta y octavas que se apagan a distinto ritmo, con dos voces que baten. */
  private bronce(f: number, v: number, dur: number, en = 0): void { for (const [k, q, l] of [[0.5, 0.5, 1], [1, 1, 0.8], [1.004, 0.6, 0.8], [1.2, 0.5, 0.55], [1.5, 0.3, 0.45], [2, 0.5, 0.4], [2.74, 0.24, 0.25], [4.1, 0.14, 0.14]]) this.tono({ f: f * k, v: v * q, dur: dur * l, en }); this.soplo({ f: f * 9, a: f * 4, v: v * 0.35, dur: 0.05, q: 1, en }); }
  private bombo(v: number, f = 130, dur = 0.22): void { this.tono({ f, a: 38, v, dur }); this.soplo({ f: 900, a: 200, v: v * 0.5, dur: 0.05, filtro: 'lowpass' }); }
  /** Ubica el próximo sonido en el mundo. */
  private lugar(g: Partida, p?: V3): void { if (!p) { this.pan = 0; this.aten = 1; return; } const j = g.jugador, d = dist(p, j.pos); this.aten = lim(1.15 - d / 60, 0.12, 1); this.pan = d < 1.5 ? 0 : -Math.sin(difAng(Math.atan2(p.x - j.pos.x, p.z - j.pos.z), j.yaw)) * 0.8; }
  /** Evita que diez sonidos iguales caigan en el mismo instante. */
  private cada(k: string, s: number): boolean { const t = this.c!.currentTime; if (t - (this.ultimos.get(k) ?? -9) < s) return false; this.ultimos.set(k, t); return true; }

  suceso(s: Sucedido, g: Partida): void {
    if (!this.c) return; const d = s.d; this.lugar(g, ['golpe', 'muerte', 'explosion', 'bola', 'zona', 'onda', 'escudo', 'picada', 'chilla', 'mortero', 'revienta', 'choca', 'rayo', 'quema', 'aparece'].includes(s.t) ? d.p : undefined); const az = 0.92 + Math.random() * 0.16;
    switch (s.t) {
      case 'corte': this.soplo({ f: 900 * az, a: 3600, v: 0.34, dur: 0.15, q: 1.6 }); if (d.n === 3) this.soplo({ f: 300, a: 1500, v: 0.3, dur: 0.22, q: 0.9 }); break;
      case 'golpe': if (!this.cada('golpe', 0.03)) break; this.bombo(d.tipo === 'brasa' ? 0.1 : 0.4, 170 * az, 0.12); this.soplo({ f: 2600 * az, a: 700, v: d.tipo === 'brasa' ? 0.08 : 0.32, dur: 0.09, q: 0.7 }); break;
      case 'muerte': this.bombo(0.62, 150 * az, 0.26); this.soplo({ f: 5200, a: 500, v: 0.42, dur: 0.24, q: 0.6 }); this.metal(520 * az, 0.13, 0.5); if (d.elite) this.metal(880, 0.18, 0.9); break;
      case 'escudo': this.metal(340 * az, 0.3, 0.35); this.soplo({ f: 3000, v: 0.2, dur: 0.05 }); break;
      case 'desvio': this.soplo({ f: 1800, a: 900, v: 0.16, dur: 0.09, q: 3 }); break;
      case 'parry': this.metal(d.perfecto ? 1180 : 760, d.perfecto ? 0.4 : 0.24, d.perfecto ? 0.9 : 0.4); if (d.perfecto) this.bombo(0.6, 110, 0.35); break;
      case 'critico': this.metal(1500 * az, 0.12, 0.2); break;
      case 'cohete': this.bombo(0.4, 200, 0.16); this.soplo({ f: 1400, a: 260, v: 0.42, dur: 0.3, q: 0.6 }); break;
      case 'escopeta': this.bombo(0.75, 210, 0.2); this.soplo({ f: 4200, a: 400, v: 0.62, dur: 0.2, filtro: 'lowpass' }); break;
      case 'explosion': this.tono({ f: 95 * az, a: 26, v: 0.85, dur: 0.55 }); this.soplo({ f: 2400, a: 90, v: 0.75, dur: 0.6, filtro: 'lowpass' }); break;
      case 'revienta': this.bombo(0.65, 120, 0.4); this.soplo({ f: 1800, a: 160, v: 0.4, dur: 0.35, filtro: 'lowpass' }); break;
      case 'salta': this.soplo({ f: 6000, a: 2000, v: 0.26, dur: 0.12, q: 4 }); break;
      case 'disco': this.soplo({ f: 700, a: 2400, v: 0.3, dur: 0.22, q: 3 }); this.metal(300, 0.1, 0.3); break;
      case 'atrapa': this.metal(620, 0.2, 0.16); this.bombo(0.2, 200, 0.08); break; case 'clava': case 'rebote': this.metal(460 * az, 0.2, 0.3); break;
      case 'lance': case 'embiste': this.soplo({ f: 300, a: 2600, v: 0.5, dur: 0.24, q: 1.1 }); this.bombo(0.3, 120, 0.18); break;
      case 'gancho': this.metal(900, 0.16, 0.25); this.soplo({ f: 1200, a: 4200, v: 0.25, dur: 0.18, q: 2 }); break; case 'gancho-fin': this.soplo({ f: 2200, a: 600, v: 0.18, dur: 0.14, q: 2 }); break;
      case 'salva': case 'caza': case 'tajo': this.tono({ f: 60, a: 480, v: 0.4, dur: 0.5, tipo: 'sawtooth' }); this.metal(700, 0.3, 1.2); break; case 'tajo-paso': this.metal(980 + (d.i ?? 0) * 90, 0.26, 0.4); this.soplo({ f: 6000, a: 1200, v: 0.36, dur: 0.1 }); break; case 'tajo-fin': this.bombo(1, 100, 0.7); this.metal(240, 0.4, 1.6); break;
      case 'salto': this.soplo({ f: 500, a: 1100, v: 0.13, dur: 0.09 }); break; case 'salto-aire': this.soplo({ f: 700, a: 2600, v: 0.24, dur: 0.16, q: 1.6 }); break; case 'salto-pared': this.bombo(0.24, 190, 0.09); this.soplo({ f: 900, a: 2200, v: 0.2, dur: 0.14 }); break;
      case 'marea': if (!d.cerca) break; for (const [i, n] of (d.sube ? [0, 2, 4] : [4, 2, 0]).entries()) this.bronce(grado(this.raiz + 12, n), 0.13, 2.4, i * 0.42); this.soplo({ f: d.sube ? 180 : 700, a: d.sube ? 900 : 160, v: 0.24, dur: 2.6, q: 0.7, ataque: 0.7 }); break;
      case 'salpica': case 'surca': this.soplo({ f: 900, a: 260, v: Math.min(0.32, 0.1 + d.v * 0.012), dur: 0.3, q: 0.8 }); break; case 'quiebre': this.soplo({ f: 7200, a: 1100, v: 0.34, dur: 0.95, q: 0.6, ataque: 0.01 }); for (const [i, f] of [2300, 3100, 1700, 2700].entries()) this.soplo({ f: f * az, v: 0.3, dur: 0.028, q: 9, en: 0.03 + i * 0.045 }); this.metal(980 * az, 0.2, 0.5, 0.04); if (d.k === 'campana') { this.bombo(0.9, 90, 0.8); this.bronce(131, 0.34, 3, 0.05); } break; case 'vapor-lanza': case 'corriente-lanza': this.soplo({ f: 2400, a: 5200, v: 0.26, dur: 0.4, q: 0.8 }); break; case 'campana': this.bronce(110, 0.42, 4.2); this.bombo(0.5, 82, 0.5); break; case 'campana-arde': this.tono({ f: 55, a: 220, v: 0.3, dur: 1.6, tipo: 'sawtooth', ataque: 0.5 }); this.soplo({ f: 400, a: 3400, v: 0.26, dur: 1.6, q: 1, ataque: 0.6 }); break; case 'sello-entra': case 'sello-sale': this.soplo({ f: 300, a: 2400, v: 0.4, dur: 0.6, q: 0.8 }); this.metal(330, 0.24, 1.2); break; case 'sello-va': this.metal(880, 0.2, 0.4); break; case 'sello-falla': this.metal(160, 0.36, 0.6); break; case 'sello-abre': this.metal(880, 0.3, 1.2); this.metal(1320, 0.26, 1.4); break; case 'aguja': this.soplo({ f: 5200 * az, a: 2600, v: 0.13, dur: 0.05, q: 4 }); break; case 'hilo': this.metal(1320 * az, 0.2, 0.5); this.soplo({ f: 1800, a: 6400, v: 0.2, dur: 0.18, q: 3 }); break; case 'hilo-falla': this.metal(420, 0.08, 0.08); break; case 'hilo-corta': this.soplo({ f: 6800 * az, a: 2400, v: 0.2, dur: 0.08, q: 2 }); break; case 'jala': this.soplo({ f: 500, a: 4200, v: 0.36, dur: 0.22, q: 1.6 }); break; case 'hebra-choca': this.bombo(0.4, 150, 0.16); break; case 'honda': this.metal(660 + d.k * 330, 0.3, 0.5); this.soplo({ f: 400, a: 3000, v: 0.4, dur: 0.24, q: 1 }); break; case 'cierre': this.soplo({ f: 700, a: 7600, v: 0.42, dur: 0.34, q: 2 }); break; case 'cierre-fin': this.metal(1760, 0.34, 1.2); this.bombo(0.5, 110, 0.3); break; case 'riel': this.metal(740, 0.16, 0.3); this.soplo({ f: 1800, a: 3200, v: 0.2, dur: 0.18, q: 3 }); break; case 'aterriza': this.bombo(lim(d.v / 40, 0.07, 0.6), 110, 0.13); break; case 'slide': this.soplo({ f: 2200, a: 500, v: 0.24, dur: 0.4, q: 0.7 }); break; case 'impulso': this.soplo({ f: 350, a: 3000, v: 0.42, dur: 0.2, q: 0.9 }); break; case 'trepa': this.bombo(0.2, 160, 0.08); break;
      case 'herido': this.bombo(0.75, 90, 0.3); this.tono({ f: 220, a: 70, v: 0.32, dur: 0.24, tipo: 'sawtooth' }); this.soplo({ f: 700, a: 200, v: 0.4, dur: 0.18, filtro: 'lowpass' }); break; case 'absorbe': this.metal(1400, 0.3, 0.7); break;
      case 'bola': if (d.de === 'enemigo' && this.cada('bola', 0.05)) this.tono({ f: 520, a: 170, v: 0.2, dur: 0.18, tipo: 'square' }); break; case 'desvia': this.metal(1000 * az, 0.26, 0.3); break;
      case 'onda': this.bombo(0.95, 80, 0.5); this.soplo({ f: 500, a: 80, v: 0.6, dur: 0.6, filtro: 'lowpass' }); break; case 'chilla': this.tono({ f: 1500, a: 2700, v: 0.24, dur: 0.38, tipo: 'sawtooth', ataque: 0.05 }); break; case 'picada': this.soplo({ f: 3400, a: 500, v: 0.5, dur: 0.4, q: 2 }); break;
      case 'mortero': this.bombo(0.65, 95, 0.25); this.tono({ f: 1500, a: 420, v: 0.12, dur: d.t }); break; case 'zona': if (this.cada('zona', 0.05)) { this.tono({ f: 80, a: 30, v: 0.65, dur: 0.4 }); this.soplo({ f: 3000, a: 300, v: 0.45, dur: 0.35, q: 0.6 }); } break;
      case 'avisa': if (d.r > 40) for (let i = 0; i < 3; i++) this.tono({ f: 330, a: 440, v: 0.15, dur: 0.2, en: i * 0.26, tipo: 'square' }); else if (this.cada('avisa', 0.09)) this.tono({ f: 620, a: 760, v: 0.1, dur: 0.13, tipo: 'triangle' }); break;
      case 'aparece': if (this.cada('aparece', 0.08)) this.soplo({ f: 1200, a: 3800, v: 0.13, dur: 0.35, q: 6, ataque: 0.2 }); break;
      case 'disco-tomado': this.acorde([0, 4, 7], 0.15, 0.06, 0.4); break; case 'nivel': this.acorde([0, 2, 4, 7, 9], 0.2, 0.06, 0.6); break; case 'mejora': this.metal(880, 0.26, 0.9); this.bombo(0.35, 140, 0.2); break; case 'altar': this.metal(330, 0.28, 1.4); break; case 'premio': case 'record': this.acorde([0, 4, 7, 11, 14], 0.24, 0.08, 0.9); break; case 'alba': this.acorde([0, 2, 4, 7, 9, 11, 14], 0.3, 0.07, 1.4); break;
      case 'rango': if (d.sube) this.acorde([d.r * 2, d.r * 2 + 4], 0.16, 0.05, 0.3); break; case 'encierro': this.metal(110, 0.6, 1.2); this.bombo(0.85, 80, 0.5); break; case 'sala-limpia': this.acorde([0, 4, 7, 9], 0.22, 0.09, 0.9); this.metal(220, 0.3, 1); break; case 'region': this.metal(147, 0.5, 3); break;
      case 'jefe': case 'fase': case 'dia': for (const f of [49, 73.5, 98]) this.tono({ f, a: f * 0.94, v: 0.42, dur: 2, tipo: 'sawtooth', ataque: 0.08 }); this.bombo(1, 70, 0.9); break; case 'ataque': this.tono({ f: 98, a: 147, v: 0.22, dur: 0.35, tipo: 'sawtooth', ataque: 0.05 }); break;
      case 'jefe-muere': case 'dia-cae': this.bombo(1, 90, 1.4); this.soplo({ f: 5000, a: 80, v: 0.7, dur: 1.6, filtro: 'lowpass' }); this.acorde([0, 4, 7, 11, 14], 0.3, 0.13, 1.8); break; case 'caida': this.soplo({ f: 2500, a: 160, v: 0.5, dur: 0.6, q: 0.8 }); break;
      case 'fin': if (d.f === 'gano') { this.acorde([-7, -3, 0, 4, 7, 11, 14], 0.36, 0.17, 4); this.metal(98, 0.7, 5); } else { this.tono({ f: 196, a: 36, v: 0.6, dur: 1.8, tipo: 'sawtooth' }); this.bombo(0.9, 70, 1.4); } break;
    } this.lugar(g);
  }
  private acorde(g: number[], v: number, entre: number, dur: number): void { if (!this.c) return; g.forEach((x, i) => { this.tono({ f: grado(this.raiz + 36, x), v, dur, en: i * entre, tipo: 'triangle', pan: 0 }); }); }
  /** Una mitad que cae: contra el piso suena a hierro; en el agua, silba y se apaga. */
  cae(p: V3, agua: boolean, g: Partida): void { if (!this.c || !this.cada(agua ? 'silba' : 'cae', 0.07)) return; this.lugar(g, p); const az = 0.9 + Math.random() * 0.2; if (agua) { this.soplo({ f: 6200 * az, a: 1500, v: 0.3, dur: 0.75, q: 0.7, ataque: 0.012 }); this.soplo({ f: 900, a: 240, v: 0.22, dur: 0.22, q: 0.8 }); } else { this.bombo(0.16, 150 * az, 0.08); this.metal(310 * az, 0.07, 0.22); } this.lugar(g); }
  /** Un toque para los menús. */
  toque(fuerte = false): void { if (!this.c) return; this.aten = 1; this.pan = 0; this.metal(fuerte ? 520 : 1100, fuerte ? 0.2 : 0.07, fuerte ? 0.5 : 0.08); }

  /** El aviso de cada enemigo tiene su propia voz: se reconoce sin mirar. */
  private voz(k: Clave): void {
    if (k === 'enjambre') { for (const en of [0, 0.09]) this.soplo({ f: 3200, v: 0.24, dur: 0.045, q: 5, en }); } else if (k === 'tirador') this.tono({ f: 420, a: 1250, v: 0.17, dur: 0.8, ataque: 0.1 }); else if (k === 'guardian') this.tono({ f: 62, a: 96, v: 0.5, dur: 0.85, tipo: 'sawtooth', ataque: 0.1 });
    else if (k === 'vigia') this.tono({ f: 900, a: 1800, v: 0.1, dur: 1.05, tipo: 'square', ataque: 0.2 }); else if (k === 'plomada') for (let i = 0; i < 4; i++) this.tono({ f: 1250, v: 0.13, dur: 0.12, en: i * (0.34 - i * 0.05) }); else if (k === 'zarza') for (let i = 0; i < 5; i++) this.soplo({ f: 900 + i * 260, v: 0.24, dur: 0.05, q: 8, en: i * 0.07 }); else if (k === 'mortero') this.tono({ f: 130, a: 260, v: 0.34, dur: 0.5, tipo: 'triangle' });
  }
  actualizar(g: Partida, dt: number): void {
    if (!this.c) return; const c = this.c, t = c.currentTime, j = g.jugador, v = j.rapidez; this.viento.g.gain.setTargetAtTime(lim((v - 8) / 24, 0, 1) ** 1.4 * 0.5, t, 0.08); this.viento.f.frequency.setTargetAtTime(240 + v * 46, t, 0.08);
    const vivos = new Set<number>(); for (const e of g.enemigos) { vivos.add(e.id); if (e.estado === 'prepara' && this.estados.get(e.id) !== 'prepara') { this.lugar(g, e.pos); this.voz(e.k); } this.estados.set(e.id, e.estado); } for (const id of this.estados.keys()) if (!vivos.has(id)) this.estados.delete(id); this.lugar(g);
    if (j.enSuelo && !j.slide && v > 3) { this.corre += v * dt; if (this.corre > 3.1) { this.corre = 0; this.bombo(0.09, 150, 0.06); this.soplo({ f: 1400, v: 0.07, dur: 0.05 }); } } else if (j.riel) { this.corre += v * dt; if (this.corre > 3.4) { this.corre = 0; this.soplo({ f: 2600 + v * 60, v: 0.09, dur: 0.04, q: 6 }); } } else if (j.pared) { this.corre += v * dt; if (this.corre > 2.4) { this.corre = 0; this.soplo({ f: 1900, v: 0.12, dur: 0.06 }); } }
    this.continuo(g, t); if (g.reloj < 15) { this.seca -= dt; if (this.seca <= 0) { this.seca = g.reloj < 6 ? 0.5 : 1; this.tono({ f: 1050, v: 0.16, dur: 0.05, tipo: 'square' }); } }
    const pelea = g.enemigos.some((e) => e.estado !== 'nace') ? 1 : 0, r = g.estilo.rango, jefe = g.jefe || g.final?.fase ? 1 : 0, moja = g.castillo.tramos[g.tramo].region === 'temple' ? 1 : 0, meta = [0.5, pelea || jefe ? 0.8 : 0.22, Math.max(pelea * 0.55, r >= 1 ? 0.8 : 0, jefe), (r >= 2 || jefe ? 0.6 : 0) * (moja ? 0.35 : 1), r >= 3 ? 0.62 : 0, moja * (pelea || jefe ? 0.6 : 0.85)]; this.brillo.frequency.setTargetAtTime([2600, 4200, 7500, 12000, 18000][jefe ? Math.max(3, r) : r], t, 0.5); this.capas.forEach((k, i) => { k.gain.setTargetAtTime(meta[i], t, i ? 0.35 : 0.8); });
    const raiz = RAIZ[g.castillo.tramos[g.tramo].region]; if (raiz !== this.raiz) { this.raiz = raiz; this.zumbido.forEach((o, i) => { o.frequency.setTargetAtTime(hz(raiz + [0, 0.09, 7.02][i]), t, 0.8); }); }
    if (this.tNota < t - 0.3) this.tNota = t + 0.05; while (this.tNota < t + 0.14) { this.compas(this.nota++, this.tNota - t, jefe); this.tNota += PASO; }
  }
  /** Lo que suena mientras dura: acero bajo los pies, agua cerca, hilo que se tensa y oídos tapados al bucear. */
  private continuo(g: Partida, t: number): void {
    const j = g.jugador, v = j.rapidez, B = this.bucles, pon = (b: Bucle, k: number, f: number, o = 0, s = 0.07): void => { b.g.gain.setTargetAtTime(k, t, s); b.f.frequency.setTargetAtTime(f, t, s); if (o) b.o!.frequency.setTargetAtTime(o, t, s); }, rv = j.riel ? Math.abs(j.riel.v) : 0, hilo = j.riel?.r.k === 'hilo' ? 1.5 : 1;
    pon(B.riel, rv ? lim(rv / 34, 0.12, 1) * 0.3 : 0, (900 + rv * 62) * hilo); pon(B.canto, rv ? lim(rv / 40, 0, 1) * 0.09 : 0, 500 + rv * 55, (70 + rv * 5.2) * hilo);
    let q = 0; for (const a of j.aguas) { const b = a.caja, d = Math.hypot(Math.max(b.min.x - j.pos.x, 0, j.pos.x - b.max.x), (j.pos.y - a.y) * 1.4, Math.max(b.min.z - j.pos.z, 0, j.pos.z - b.max.z)); q = Math.max(q, lim(1 - d / 16, 0, 1) * (0.07 + Math.min(0.08, a.vel * 0.008))); } const bajo = j.hondo > j.alto * 0.85;
    pon(B.agua, j.surca ? 0.2 + 0.2 * lim(v / 26, 0, 1) : bajo ? 0.2 : q, j.surca ? 900 + v * 60 : bajo ? 220 : 620 + 160 * Math.sin(t * 1.3)); this.tapon.frequency.setTargetAtTime(bajo ? 520 : 20000, t, bajo ? 0.05 : 0.12);
    const k = g.clase instanceof Hilandera ? g.clase.tension : 0; pon(B.hilo, k > 0 ? 0.05 + 0.13 * k : 0, 500 + 2600 * k, 150 * 2 ** (k * 1.6) * (1 + 0.012 * k * Math.sin(t * 38)), 0.03);
  }
  /** Un dieciseisavo de música: cada capa decide si toca. */
  private compas(n: number, en: number, jefe: number): void {
    const [, bombo, bajo, arpa, filo, temple] = this.capas, k = n % 16, barra = Math.floor(n / 16) % 8, base = [0, 0, 5, 1, 0, 0, 3, 4][barra], R = this.raiz; this.pan = 0; this.aten = 1;
    if (k === 0 || k === 8 || (jefe && (k === 6 || k === 11 || k === 14))) this.tono({ f: 120, a: 40, v: 0.5, dur: 0.2, en }, bombo); if (k % 4 === 2) this.soplo({ f: 7000, v: 0.07, dur: 0.04, q: 0.7, filtro: 'highpass', en }, bombo); if (k === 4 || k === 12) this.soplo({ f: 1700, a: 700, v: 0.24, dur: 0.12, en, q: 0.8 }, bajo);
    if ([0, 3, 6, 8, 10, 14].includes(k)) this.tono({ f: grado(R, base + (k === 14 ? 4 : k === 6 ? 7 : 0)), v: 0.24, dur: 0.17, tipo: 'sawtooth', en }, bajo);
    if (k % 2 === 0 || jefe) this.tono({ f: grado(R + 24, base + [0, 4, 7, 9, 11, 7, 4, 2][Math.floor(k / 2)] + (barra > 3 ? 2 : 0)), v: 0.085, dur: 0.14, tipo: 'square', en, pan: k % 4 ? 0.4 : -0.4 }, arpa);
    if (k === 0 || k === 6 || k === 12) this.tono({ f: grado(R + 36, base + [7, 8, 11][k / 6] - (barra % 2)), v: 0.15, dur: 0.5, tipo: 'triangle', ataque: 0.02, en }, filo);
    // EL TEMPLE: un coro de bronce que respira cada dos compases y gotas que caen con su eco
    if (n % 32 === 0) for (const [i, x] of [0, 4, 9].entries()) this.tono({ f: grado(R + 12, base + x), v: 0.075, dur: 3.9, ataque: 1.1, tipo: 'triangle', en, pan: (i - 1) * 0.5 }, temple);
    if ([1, 4, 7, 10, 13].includes(k) && (n * 7 + barra * 3) % 5 < 3) for (const [e, q] of [[0, 1], [3, 0.45], [6, 0.2]]) this.tono({ f: grado(R + 48, base + [0, 4, 2, 7, 9, 6][(n * 5 + barra) % 6]), v: 0.1 * q, dur: 0.42, en: en + e * PASO, pan: (k % 2 ? 0.5 : -0.5) * (e ? -1 : 1) }, temple);
  }
}
