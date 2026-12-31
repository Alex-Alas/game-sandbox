// La mesa de mezcla: qué suena, dónde, a través de qué pared y en qué sala. Todo pasa por acá.
import { RECETAS, fabrica, tasa, variantes } from './banco.ts';
import { ACUSTICA, respuesta, type Tamano } from './salas.ts';
import type { Pedido } from './taller.ts';
import type { Onda } from './materia.ts';
import type { Region } from '../sim/obra.ts';

/** v: fuerza; r: velocidad de la cinta; en: segundos de espera; eco: cuánto va a la sala; lp: corte de agudos. */
export interface Toque { v?: number; r?: number; en?: number; pan?: number; eco?: number; lp?: number; bus?: AudioNode; corta?: number; ataque?: number }
export interface Lugar { v: number; pan: number; lp: number; eco: number }
export const AQUI: Lugar = { v: 1, pan: 0, lp: 20000, eco: 0.2 };
export interface Lecho { g: GainNode; f: BiquadFilterNode; s: AudioBufferSourceNode | null; k: string; i: number }
/** Primero lo que se oye en los primeros segundos. */
const PRIMERO = ['toca', 'acepta', 'lecho-fragua', 'm-bordon', 'paso-piedra', 'tela', 'tajo', 'golpe-chapa', 'muerte-chapa', 'impulso', 'aterriza', 'patada', 'palanca', 'traba', 'moneda', 'lecho-aire', 'm-cuero', 'm-cuerda', 'm-cuerito', 'm-hierro', 'm-caja', 'm-coro', 'm-arco', 'm-roza', 'm-grito'];
const TECHO = 76;
export class Mesa {
  c: AudioContext; maestro: GainNode; tapon: BiquadFilterNode; efectos: GainNode; ambiente: GainNode; musica: GainNode; brillo: BiquadFilterNode; private agacha: GainNode; private eco: GainNode; private grave: BiquadFilterNode; private salas = new Map<string, { n: ConvolverNode; g: GainNode }>(); private sala = ''; private pedidas = new Set<string>();
  private banco: Map<string, AudioBuffer>; private lechos: Lecho[] = []; voces = 0; private vez = 0; private obrero: Worker | null;
  constructor(c: AudioContext, banco: Map<string, AudioBuffer>, obrero: Worker | null) {
    this.c = c; this.banco = banco; this.obrero = obrero; const g = (v = 1): GainNode => { const n = c.createGain(); n.gain.value = v; return n; }, f = (hz: number): BiquadFilterNode => { const n = c.createBiquadFilter(); n.type = 'lowpass'; n.frequency.value = hz; n.Q.value = 0.5; return n; };
    const lima = c.createDynamicsCompressor(); lima.threshold.value = -8; lima.knee.value = 6; lima.ratio.value = 14; lima.attack.value = 0.002; lima.release.value = 0.14; this.maestro = g(); this.tapon = f(20000); const sub = c.createBiquadFilter(), panza = c.createBiquadFilter(), filo = c.createBiquadFilter(); sub.type = 'highpass'; sub.frequency.value = 34; panza.type = 'lowshelf'; panza.frequency.value = 110; panza.gain.value = -4; filo.type = 'highshelf'; filo.frequency.value = 2600; filo.gain.value = 3.5; this.maestro.connect(sub).connect(panza).connect(filo).connect(this.tapon).connect(lima).connect(c.destination);
    this.efectos = g(); this.efectos.connect(this.maestro); this.agacha = g(); this.agacha.connect(this.maestro); this.ambiente = g(); this.ambiente.connect(this.agacha); this.musica = g(); this.brillo = f(3000); this.musica.connect(this.brillo).connect(this.agacha);
    this.eco = g(); const grave = (this.grave = c.createBiquadFilter()); grave.type = 'highpass'; grave.frequency.value = 95; this.eco.connect(grave); const m = g(0.12); this.brillo.connect(m).connect(this.eco);
  }
  onda(k: string, i: number): AudioBuffer | null {
    const clave = `${k}/${i}`, b = this.banco.get(clave); if (b) return b; if (this.obrero) return i ? this.onda(k, 0) : null; const a = fabrica(k, i, tasa(k)), n = this.c.createBuffer(1, a.length, tasa(k)); n.copyToChannel(a, 0); this.banco.set(clave, n); return n;
  }
  toca(k: string, t: Toque = {}, l: Lugar = AQUI): void {
    if (!RECETAS[k]) return; const v = (t.v ?? 0.5) * l.v; if (v < 0.004 || (this.voces > TECHO && v < 0.25)) return; const c = this.c, n = variantes(k), b = this.onda(k, n > 1 ? (this.vez = (this.vez + 1 + Math.floor(Math.random() * (n - 1))) % 997) % n : 0); if (!b) return;
    const s = c.createBufferSource(), g = c.createGain(), en = c.currentTime + Math.max(0, t.en ?? 0), lp = Math.min(t.lp ?? 20000, l.lp); s.buffer = b; s.playbackRate.value = t.r ?? 0.95 + Math.random() * 0.1; if (t.ataque) { g.gain.setValueAtTime(0.0001, en); g.gain.linearRampToValueAtTime(v, en + t.ataque); } else g.gain.setValueAtTime(v, en); let fin: AudioNode = g; s.connect(g); s.start(en);
    if (t.corta) { g.gain.setValueAtTime(v, en + t.corta * 0.7); g.gain.linearRampToValueAtTime(0, en + t.corta); s.stop(en + t.corta + 0.02); } if (lp < 16000) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = 0.4; fin = fin.connect(f); }
    const p = c.createStereoPanner(); p.pan.value = Math.max(-0.92, Math.min(0.92, t.pan ?? l.pan)); fin.connect(p); p.connect(t.bus ?? this.efectos); const e = t.eco ?? l.eco; if (e > 0.01) { const w = c.createGain(); w.gain.value = e; p.connect(w).connect(this.eco); } this.voces++; s.onended = () => { this.voces--; p.disconnect(); };
  }
  /** Un sonido que no termina; se le lleva el volumen cuadro a cuadro. */
  lecho(k: string, i = 0, pan = 0, bus: AudioNode = this.ambiente): Lecho { const c = this.c, g = c.createGain(), f = c.createBiquadFilter(), p = c.createStereoPanner(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 18000; f.Q.value = 0.4; p.pan.value = pan; f.connect(g).connect(p).connect(bus); const l: Lecho = { g, f, s: null, k, i }; this.lechos.push(l); this.arranca(l); return l; }
  private arranca(l: Lecho): void { const b = this.banco.get(`${l.k}/${l.i}`) ?? (this.obrero ? null : this.onda(l.k, l.i)); if (!b || l.s) return; l.s = this.c.createBufferSource(); l.s.buffer = b; l.s.loop = true; l.s.connect(l.f); l.s.start(0, Math.random() * b.duration); }
  pon(l: Lecho, v: number, r = 1, lp = 18000, s = 0.08): void { const t = this.c.currentTime; if (!l.s && v > 0) this.arranca(l); l.g.gain.setTargetAtTime(v, t, s); l.f.frequency.setTargetAtTime(lp, t, s); l.s?.playbackRate.setTargetAtTime(r, t, s); }
  /** Un golpe fuerte aparta la música y el ambiente un momento. */
  aparta(k: number, s = 0.35): void { const t = this.c.currentTime, g = this.agacha.gain; g.cancelScheduledValues(t); g.setTargetAtTime(1 - k, t, 0.012); g.setTargetAtTime(1, t + 0.07, s); }
  /** Entrar a otra sala cambia cómo responde todo. Las colas viejas terminan de apagarse solas. */
  entra(r: Region, tam: Tamano, abierto: boolean): void {
    const k = [r, abierto ? 2 : tam, abierto].join(); if (k === this.sala || !this.alista(r, abierto ? 2 : tam, abierto)) return; const t = this.c.currentTime, s = this.salas.get(k)!, v = this.salas.get(this.sala); this.sala = k;
    this.grave.connect(s.n); s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(ACUSTICA[r].moja * 0.75, t, 0.18); if (v) { this.grave.disconnect(v.n); v.g.gain.setTargetAtTime(0, t, 0.9); }
  }
  /** Deja una sala lista para sonar. Cargar su respuesta traba un instante, por eso se hace en el menú. */
  alista(r: Region, tam: Tamano, abierto: boolean): boolean {
    const k = [r, tam, abierto].join(); if (this.salas.has(k)) return true; const c = this.c, sr = c.sampleRate; let b = this.banco.get(k); if (!b) { if (this.obrero) { if (!this.pedidas.has(k)) { this.pedidas.add(k); this.obrero.postMessage({ sala: [r, tam, abierto], sr } satisfies Pedido); } return false; } b = this.guarda(k, respuesta(sr, r, tam, abierto), sr); }
    const n = c.createConvolver(), g = c.createGain(); g.gain.value = 0; n.normalize = false; n.buffer = b; n.connect(g).connect(this.efectos); this.salas.set(k, { n, g }); this.banco.delete(k); return true;
  }
  /** Una sala por vez, mientras nadie juega. */
  prepara(): boolean { const l = (Object.keys(ACUSTICA) as Region[]).flatMap((r) => ([[2, false], [1, false], [0, false], [2, true]] as [Tamano, boolean][]).map(([t, a]) => [r, t, a] as const)).filter((x) => !this.salas.has(x.join())); for (const x of l) if (this.obrero && !this.banco.has(x.join())) this.alista(...x); const y = l.find((x) => this.banco.has(x.join()) || !this.obrero); if (y) this.alista(...y); return l.length > 0; }
  guarda(k: string, l: Onda[], sr: number): AudioBuffer { const b = this.c.createBuffer(l.length, l[0].length, sr); l.forEach((a, i) => { b.copyToChannel(a, i); }); this.banco.set(k, b); return b; }
}
/** Manda a fabricar todo el banco, lo urgente adelante. */
export function encarga(o: Worker): void { const ks = [...PRIMERO, ...Object.keys(RECETAS).filter((k) => !PRIMERO.includes(k))]; for (let i = 0; i < 6; i++) for (const k of ks) if (i < variantes(k)) o.postMessage({ k, i, sr: tasa(k) } satisfies Pedido); }
