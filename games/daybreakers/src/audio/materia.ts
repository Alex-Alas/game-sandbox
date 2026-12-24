// De qué está hecho un sonido: modos que resuenan, aire filtrado, cuerdas, gargantas y cosas que crujen. Matemática pura, sin navegador.
export type Onda = Float32Array<ArrayBuffer>;
export type Az = () => number;
export const TAU = Math.PI * 2;
export const azar = (s: number): Az => { let e = s >>> 0; return () => { let t = (e = (e + 0x6d2b79f5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const nueva = (sr: number, s: number): Onda => new Float32Array(Math.max(1, Math.ceil(sr * s)));
/** Sube en `a` segundos y se apaga con constante `d`. */
export const cae = (a: number, d: number) => (t: number): number => Math.min(1, t / a) * Math.exp(-Math.max(0, t - a) / d);
/** Sube hasta `m`, llega a cero en `l`. */
export const onda = (m: number, l: number) => (t: number): number => t >= l ? 0 : t < m ? Math.sin((t / m) * Math.PI / 2) ** 2 : Math.cos(((t - m) / (l - m)) * Math.PI / 2) ** 2;
export function suma(a: Onda, b: Onda, v = 1, en = 0, sr = 44100): Onda { const o = Math.floor(en * sr), n = Math.min(b.length, a.length - o); for (let i = 0; i < n; i++) a[o + i] += b[i] * v; return a; }
export function satura(a: Onda, k: number): Onda { const n = Math.tanh(k); for (let i = 0; i < a.length; i++) a[i] = Math.tanh(a[i] * k) / n; return a; }
/** Deja el pico en `p`, quita la continua y cierra la cola para que no chasquee. */
export function acaba(a: Onda, p = 0.9, cola = 220): Onda { let m = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { const v = a[i]; y = v - x + 0.9985 * y; x = v; a[i] = y; m = Math.max(m, Math.abs(y)); } const k = m > 1e-6 ? p / m : 0, c = Math.min(cola, a.length); for (let i = 0; i < a.length; i++) a[i] *= k * Math.min(1, (a.length - 1 - i) / c); return a; }

/** Un cuerpo que se golpea: cada modo es [frecuencia, fuerza, segundos hasta apagarse]. */
export function modos(sr: number, dur: number, l: [number, number, number][]): Onda {
  const a = nueva(sr, dur); for (const [f, v, t60] of l) { if (f > sr * 0.45 || f < 15) continue; const w = (TAU * f) / sr, r = Math.exp(-6.91 / (t60 * sr)), c = 2 * Math.cos(w) * r, q = r * r, n = Math.min(a.length, Math.ceil(t60 * sr * 1.3)); let y1 = 0, y2 = -Math.sin(w) * v / r; for (let i = 0; i < n; i++) { const y = c * y1 - q * y2; a[i] += y; y2 = y1; y1 = y; } } return a;
}
/** Las proporciones de cada material. Lo que hace que el hierro no suene a campana ni la campana a hierro. */
export const RAZON = { chapa: [1, 1.58, 2.24, 2.92, 3.46, 4.07, 5.13, 6.21, 7.4, 8.83, 10.6], barra: [1, 2.756, 5.404, 8.933, 13.34], campana: [0.5, 1, 1.004, 1.19, 1.5, 2, 2.01, 2.52, 3.01, 4.17, 5.43, 6.8], vidrio: [1, 2.32, 4.25, 6.63, 9.38, 12.2], piedra: [1, 1.42, 1.93, 2.71, 3.3], madera: [1, 2.1, 3.9, 5.6] };
export function cuerpo(sr: number, dur: number, f: number, m: keyof typeof RAZON, az: Az, o: { t60?: number; brillo?: number; suelto?: number } = {}): Onda { const { t60 = dur, brillo = 0.8, suelto = 0.02 } = o; return modos(sr, dur, RAZON[m].map((k, i) => [f * k * (1 + (az() - 0.5) * suelto * 2), brillo ** i * (0.6 + az() * 0.8), (t60 / k ** 0.65) * (0.7 + az() * 0.6)] as [number, number, number])); }

export type Paso = 'lp' | 'bp' | 'hp';
/** Aire o fricción: ruido por un filtro que se mueve. */
export function aire(sr: number, dur: number, az: Az, f: (t: number) => number, q: number, env: (t: number) => number, tipo: Paso = 'bp', color = 0): Onda {
  const a = nueva(sr, dur); let i1 = 0, i2 = 0, a1 = 0, a2 = 0, a3 = 0, e = 0, de = 0, rosa = 0; const k = 1 / q;
  for (let i = 0; i < a.length; i++) { if (!(i & 31)) { const t = i / sr, g = Math.tan(Math.PI * Math.min(0.46, Math.max(18, f(t)) / sr)); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; const s = env(t + 32 / sr); de = (s - e) / 32; } e += de; const b = az() * 2 - 1; rosa += (b - rosa) * 0.12; const x = b + (rosa * 3 - b) * color, v3 = x - i2, v1 = a1 * i1 + a2 * v3, v2 = i2 + a2 * i1 + a3 * v3; i1 = 2 * v1 - i1; i2 = 2 * v2 - i2; a[i] = (tipo === 'lp' ? v2 : tipo === 'bp' ? k * v1 * 2 : x - k * v1 - v2) * e; } return a;
}
/** Golpe de pecho: un seno que se desploma, con algo de saturación. */
export function pecho(sr: number, dur: number, f0: number, f1: number, baja: number, d: number, k = 1.8): Onda { const a = nueva(sr, dur); let p = 0; for (let i = 0; i < a.length; i++) { const t = i / sr; p += (TAU * (f1 + (f0 - f1) * Math.exp(-t / baja))) / sr; a[i] = Math.sin(p) * Math.min(1, t / 0.0015) * Math.exp(-t / d); } return satura(a, k); }
/** Cuerda pulsada (Karplus-Strong), afinada con retardo fraccionario. */
export function cuerda(sr: number, dur: number, f: number, az: Az, brillo = 0.5, t60 = dur): Onda { const a = nueva(sr, dur), n = sr / f - 0.5, N = Math.floor(n), fr = n - N, l = new Float32Array(N + 1), g = 10 ** (-3 / (f * t60)); let s = 0; for (let i = 0; i <= N; i++) { s += ((az() * 2 - 1) - s) * (0.15 + brillo * 0.85); l[i] = s; } let w = 0, y = 0; for (let i = 0; i < a.length; i++) { const x = l[w] * (1 - fr) + l[(w + N) % (N + 1)] * fr; y = (x * (0.5 + brillo * 0.45) + y * (0.5 - brillo * 0.45)) * 1; a[i] = l[w]; l[w] = y * g; w = (w + 1) % (N + 1); } return a; }
/** Vocales como [frecuencia, fuerza, ancho] de sus formantes. */
export const VOCAL = { a: [[730, 1, 8], [1090, 0.5, 9], [2440, 0.22, 11], [3400, 0.1, 12]], o: [[430, 1, 8], [820, 0.45, 9], [2400, 0.1, 11], [3200, 0.05, 12]], u: [[310, 1, 7], [700, 0.25, 9], [2240, 0.05, 11], [3100, 0.03, 12]], e: [[500, 1, 8], [1750, 0.4, 10], [2480, 0.25, 11], [3500, 0.1, 12]] } as const;
/** Una garganta: pulsos con temblor y soplo, por los formantes de una vocal que se va convirtiendo en otra. */
export function garganta(sr: number, dur: number, f: (t: number) => number, de: keyof typeof VOCAL, a: keyof typeof VOCAL, az: Az, env: (t: number) => number, o: { soplo?: number; tiembla?: number; voces?: number; cuerpo?: number } = {}): Onda {
  const { soplo = 0.15, tiembla = 0.008, voces = 1, cuerpo = 1 } = o, out = nueva(sr, dur); for (let v = 0; v < voces; v++) {
    const des = 1 + (az() - 0.5) * 0.018 * Math.min(1, voces - 1), fv = 4.6 + az() * 1.4, f0 = az() * 6, st = Array.from({ length: 4 }, () => [0, 0, 0, 0, 0, 0]); let p = az(), e = 0, de0 = 0, w = 0, deriva = 0;
    for (let i = 0; i < out.length; i++) { if (!(i & 31)) { const t = i / sr, k = t / dur; deriva += ((az() - 0.5) * 0.02 - deriva) * 0.05; w = (f(t) * des * (1 + tiembla * Math.sin(TAU * fv * t + f0) + deriva)) / sr; de0 = (env(t + 32 / sr) - e) / 32; for (let m = 0; m < 4; m++) { const A = VOCAL[de][m], B = VOCAL[a][m], g = Math.tan((Math.PI * (A[0] + (B[0] - A[0]) * k) * cuerpo) / sr), q = 1 / A[2], s = st[m]; s[2] = 1 / (1 + g * (g + q)); s[3] = g * s[2]; s[4] = g * s[3]; s[5] = q * (A[1] + (B[1] - A[1]) * k); } } e += de0; p += w; if (p >= 1) p -= 1;
      const x = (p < 0.62 ? Math.sin((p / 0.62) * Math.PI) ** 2 * (1 - p) : 0) * 1.6 - 0.35 + (az() * 2 - 1) * soplo; let y = 0; for (let m = 0; m < 4; m++) { const s = st[m], v3 = x - s[1], v1 = s[2] * s[0] + s[3] * v3, v2 = s[1] + s[3] * s[0] + s[4] * v3; s[0] = 2 * v1 - s[0]; s[1] = 2 * v2 - s[1]; y += v1 * s[5] * 6; } out[i] += y * e; }
  } return out;
}
/** Algo que cruje: se pega y se suelta. Los tirones se juntan o se separan según `ritmo`, y cada uno hace sonar el cuerpo. */
export function crujido(sr: number, dur: number, az: Az, ritmo: (t: number) => number, f: number, m: keyof typeof RAZON, env: (t: number) => number): Onda { const a = nueva(sr, dur), g = [0, 1, 2].map(() => cuerpo(sr, 0.09, f * (0.94 + az() * 0.12), m, az, { t60: 0.09, brillo: 0.75 })); let t = 0; while (t < dur - 0.01) { suma(a, g[Math.floor(az() * 3)], env(t) * (0.5 + az() * 0.5), t, sr); t += (1 / Math.max(2, ritmo(t))) * (0.75 + az() * 0.5); } return a; }
/** Muchos pedacitos: esquirlas, brasas, cadena. */
export function granos(sr: number, dur: number, az: Az, n: number, hace: (i: number) => Onda, cuando: (q: number) => number, fuerza: (t: number) => number): Onda { const a = nueva(sr, dur), l = Array.from({ length: Math.min(n, 6) }, (_, i) => hace(i)); for (let i = 0; i < n; i++) { const t = cuando(az()) * dur; suma(a, l[i % l.length], fuerza(t) * (0.35 + az() * 0.65), t, sr); } return a; }
/** Cierra un lecho sobre sí mismo para que dé la vuelta sin costura. */
export function vuelta(a: Onda, sr: number, cruce = 0.8): Onda { const c = Math.floor(cruce * sr), n = a.length - c, b = new Float32Array(n); for (let i = 0; i < n; i++) b[i] = a[i]; for (let i = 0; i < c; i++) { const k = i / c; b[i] = a[i] * Math.sin((k * Math.PI) / 2) + a[n + i] * Math.cos((k * Math.PI) / 2); } return b; }
