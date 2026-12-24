// La acústica: cada sala responde según su región, su tamaño y si tiene techo. Son respuestas al impulso calculadas, no un eco genérico.
import { azar, TAU, type Onda } from './materia.ts';
import type { Region } from '../sim/obra.ts';

/** t60: cola en segundos; opaco: con qué rapidez pierde brillo; modos: lo que la sala devuelve cantando. */
export const ACUSTICA: Record<Region, { t60: number; claro: number; opaco: number; modos: number[]; moja: number }> = {
  fragua: { t60: 1.5, claro: 5200, opaco: 3.2, modos: [82, 131, 196], moja: 0.8 },
  viento: { t60: 2.5, claro: 8800, opaco: 1.7, modos: [147, 220], moja: 0.85 },
  temple: { t60: 4.1, claro: 6400, opaco: 1.3, modos: [98, 147, 233, 311], moja: 1.15 },
  filo: { t60: 3, claro: 11500, opaco: 0.9, modos: [277, 415, 622, 932], moja: 1 },
};
export type Tamano = 0 | 1 | 2;
export function respuesta(sr: number, r: Region, tam: Tamano, abierto: boolean, semilla = 7): [Onda, Onda] {
  const A = ACUSTICA[r], az = azar(semilla * 97 + tam * 13 + r.length * 31 + (abierto ? 1 : 0)), t60 = A.t60 * [0.5, 0.85, 1.25][tam] * (abierto ? 0.5 : 1), n = Math.ceil(sr * Math.min(4.6, t60 * 1.05)), metros = [9, 22, 44][tam];
  const canal = (lado: number): Onda => {
    const a = new Float32Array(n), sale = Math.floor(sr * (0.006 + metros * 0.0009)); let y = 0, y2 = 0; for (let i = sale; i < n; i++) { const t = (i - sale) / sr, c = 1 - Math.exp((-TAU * Math.max(420, A.claro * Math.exp((-t * A.opaco) / t60))) / sr), sube = Math.min(1, t / (0.012 + metros * 0.0011)); y += (az() * 2 - 1 - y) * c; y2 += (y - y2) * 0.012; a[i] = (y - y2) * sube * Math.exp((-6.91 * t) / t60) * (abierto ? 0.45 : 1); }
    for (let k = 0; k < 14; k++) { const m = metros * (0.3 + az() * 1.5), i = Math.floor((sr * m) / 343) + (lado ? 11 : 0); if (i < n - 40) { const v = (0.9 / (1 + k * 0.28)) * (az() < 0.5 ? -1 : 1) * (abierto ? 0.5 : 1); for (let q = 0; q < 26; q++) a[i + q] += v * Math.exp(-q / 6) * (az() * 0.7 + 0.3); } } // primeras paredes
    if (abierto) for (const [s, v] of [[0.19, 0.7], [0.41, 0.4], [0.7, 0.2]]) { const i = Math.floor(sr * (s + lado * 0.013)); for (let q = 0; q < 700 && i + q < n; q++) a[i + q] += (az() * 2 - 1) * v * Math.exp(-q / 150) * 0.6; } // afuera contesta lo de enfrente
    else for (const f of A.modos) { const w = (TAU * f * (1 + (lado - 0.5) * 0.004)) / sr, v = 0.05 / Math.sqrt(A.modos.length); for (let i = sale; i < n; i++) { const t = (i - sale) / sr; a[i] += Math.sin(w * i) * v * Math.min(1, t * 14) * Math.exp((-5.2 * t) / t60); } }
    return a;
  };
  const l = canal(0), d = canal(1); let e = 0; for (let i = 0; i < n; i++) e += l[i] * l[i] + d[i] * d[i]; const k = 1 / Math.sqrt(e / 2); for (let i = 0; i < n; i++) { const c = Math.min(1, (n - i) / 900) * k; l[i] *= c; d[i] *= c; } return [l, d];
}
