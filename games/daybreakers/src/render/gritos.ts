// Las palabras que se gritan solas: una estrella de cómic con su onomatopeya, impresa fuera de registro, que cae de golpe y se arranca. Se dibujan una vez cada una.
import { AlwaysDepth, CanvasTexture, Mesh, MeshBasicMaterial, type Object3D, PlaneGeometry, SRGBColorSpace, type Texture } from 'three';
import type { V3 } from '../sim/vec.ts';

/** Papel, tinta de la letra y la que se corre. */
type Tintas = readonly [string, string, string];
const T: Record<string, Tintas> = { rosa: ['#ff2e88', '#ffd51f', '#5b2bff'], amarilla: ['#ffd51f', '#ff2e88', '#18d8f0'], roja: ['#f4efe2', '#e3122e', '#18d8f0'], verde: ['#37f58a', '#f4efe2', '#ff2e88'], violeta: ['#5b2bff', '#37f58a', '#ff2e88'] };
/** Qué palabra le toca a cada suceso, con qué tintas y de qué tamaño. */
export const GRITO: Record<string, { p: readonly string[]; t: keyof typeof T; k: number }> = {
  trasvase: { p: ['SLINGSHOT!', 'WHOOOSH!'], t: 'rosa', k: 2.1 }, cebo: { p: ['PSYCH!', 'SUCKER!'], t: 'rosa', k: 1.7 }, amague: { p: ['HEH.'], t: 'amarilla', k: 0.9 },
  voladora: { p: ['WHAM!', 'KA-POW!'], t: 'amarilla', k: 1.5 }, ejecuta: { p: ['SPLAT!', 'RIP!'], t: 'rosa', k: 1.5 }, parry: { p: ['NOPE!', 'CLANG!'], t: 'roja', k: 1.2 }, caldero: { p: ['BOOM!', 'KRA-KOOM!'], t: 'amarilla', k: 2.6 }, quiebre: { p: ['KRAK!'], t: 'violeta', k: 1.3 },
  estampa: { p: ['THUD!', 'BONK!'], t: 'roja', k: 1.2 }, libera: { p: ['FREE!', 'OUT!'], t: 'verde', k: 1.7 }, alza: { p: ['RIOT!'], t: 'rosa', k: 2.7 }, derroca: { p: ['DOWN!'], t: 'amarilla', k: 3 }, jaula: { p: ['CLONK!'], t: 'violeta', k: 0.9 }, pisoton: { p: ['STOMP!'], t: 'violeta', k: 1.7 }, bolos: { p: ['CRASH!'], t: 'amarilla', k: 1.3 },
};
const CHAPA = new PlaneGeometry(1.6, 1);
const hechas = new Map<string, CanvasTexture>();
function pinta(txt: string, [papel, tinta, corre]: Tintas): CanvasTexture {
  const c = document.createElement('canvas'), W = (c.width = 512), H = (c.height = 320), x = c.getContext('2d', { willReadFrequently: true })!; let s = 7; for (const q of txt) s = (s * 31 + q.charCodeAt(0)) % 9973; const az = (): number => ((s = (s * 137 + 71) % 9973) / 9973);
  const n = 15, estrella = (k: number): void => { let z = s; const a2 = (): number => ((z = (z * 137 + 71) % 9973) / 9973); x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 + 0.1, r = i % 2 ? 0.62 + 0.1 * a2() : 0.84 + 0.16 * a2(); x.lineTo(W / 2 + Math.cos(a) * W * 0.485 * r * k, H / 2 + Math.sin(a) * H * 0.485 * r * k); } x.closePath(); };
  x.lineJoin = 'miter'; x.save(); x.translate(9, 8); estrella(0.98); x.fillStyle = corre; x.fill(); x.restore(); estrella(0.97); x.fillStyle = '#0c0a10'; x.fill(); estrella(0.88); x.fillStyle = papel; x.fill();
  x.save(); estrella(0.88); x.clip(); x.fillStyle = '#0c0a10'; for (let j = 0; j < 40; j++) for (let i = 0; i < 60; i++) { const X = i * 11 + (j % 2) * 5.5 - 20, Y = j * 9.5, r = Math.max(0, (Y / H + X / W - 1.12) * 7); if (r > 0.4) { x.beginPath(); x.arc(X, Y, Math.min(r, 5), 0, 7); x.fill(); } } x.restore();
  let t = 170; x.font = `${t}px Recorte2, Impact, sans-serif`; t = Math.min(190, (t * W * 0.66) / x.measureText(txt).width); x.font = `${t}px Recorte2, Impact, sans-serif`; x.textBaseline = 'middle'; const w = x.measureText(txt).width; let X = (W - w) / 2;
  for (const q of txt) { const a = x.measureText(q).width; x.save(); x.translate(X + a / 2, H / 2 + (az() - 0.5) * 24); x.rotate((az() - 0.5) * 0.24); const e = 0.94 + az() * 0.2; x.scale(e, e); x.textAlign = 'center'; x.lineJoin = 'round'; x.strokeStyle = '#0c0a10'; x.lineWidth = 26; x.strokeText(q, 0, 4); x.fillStyle = corre; x.fillText(q, 7, 9); x.fillStyle = tinta; x.fillText(q, 0, 4); x.restore(); X += a; }
  const tx = new CanvasTexture(c); tx.colorSpace = SRGBColorSpace; return tx;
}
export const matGrito = (map: Texture): MeshBasicMaterial => new MeshBasicMaterial({ map, transparent: true, alphaTest: 0.4, depthFunc: AlwaysDepth, depthWrite: true, fog: false });
/** Cuándo salió el último: dos gritos encimados no se leen. */ let ultimo = -9;
export function gritar(k: string, p: V3, t: number, pone: (o: Object3D, dura: number, f: (k: number) => void) => void, cam: () => Object3D | null): void {
  const G = GRITO[k]; if (!G || (t - ultimo < 0.3 && t >= ultimo && G.k < 2)) return; ultimo = t; const w = G.p[Math.floor(Math.random() * G.p.length)], id = `${w}${G.t}`; let tx = hechas.get(id); if (!tx) hechas.set(id, (tx = pinta(w, T[G.t])));
  const m = new Mesh(CHAPA, matGrito(tx)), gira = (Math.random() - 0.5) * 0.4, la = Math.random() < 0.5 ? -1 : 1; m.renderOrder = 8;
  pone(m, 0.62, (q) => { const c = cam(), n = Math.floor(q * 0.62 * 12), e = [1.7, 0.86, 1.1, 1, 1.02, 1, 0.6][n] ?? 0; if (c) { const d = Math.hypot(c.position.x - p.x, c.position.y - p.y, c.position.z - p.z), a = G.k * Math.max(0.42, Math.min(2.4, d / 9)); m.position.set(p.x, p.y + 0.5 * a + n * 0.02, p.z); m.quaternion.copy(c.quaternion); m.translateX(la * 0.45 * a); m.scale.setScalar(Math.max(0.001, e * a)); } m.rotateZ(gira + (n % 2 ? 0.05 : -0.04)); m.visible = q < 0.97; });
}
/** Deja pintadas y en la placa de video todas, de a una por turno: la primera vez que se grita no puede tironear. */
export const ensayarGritos = (sube: (t: Texture) => void, turno: (f: () => void) => void): void => { for (const k of Object.keys(GRITO)) for (const w of GRITO[k].p) turno(() => { const id = `${w}${GRITO[k].t}`; if (!hechas.has(id)) hechas.set(id, pinta(w, T[GRITO[k].t])); sube(hechas.get(id)!); }); };
