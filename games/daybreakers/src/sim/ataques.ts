// Con qué se arma un ataque de jefe: la agenda de cada uno, el descanso entre dos, y las piezas que comparten (abanicos, columnas, series).
import { aMundo } from './castillo.ts';
import { escapar, etapaDe } from './asalto.ts';
import type { Enemigo } from './enemigos.ts';
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';
import { ALTO } from './torres.ts';
import { mas, por, resta, unidad, v3, type V3 } from './vec.ts';

interface Cita { t: number; f: () => void }
export interface Jefe { en: Enemigo; tramo: number; fase: number; ataque: string; t: number; dura: number; previo: string[]; agenda: Cita[]; tajadas: number; n: number; /** Respira entre un ataque y otro, y cuánto lo vienen acosando de cerca. */ pausa: boolean; acoso: number; /** De los que, ya sin máscara, encadenan dos ataques sin respirar. */ bravo?: boolean; /** Segundos que le quedan cambiando de fase: nada lo hiere. */ muda: number }
export const lugar = (g: Partida, tramo: number, x: number, y: number, z: number): V3 => aMundo(g.castillo.tramos[tramo], v3(x, y + (g.torre?.tramo === tramo ? g.torre.piso * ALTO : 0), z));
/** Lugar en la sala; en una torre, `y` se cuenta desde el piso donde va la pelea. */
/** Elige el próximo ataque sin repetir los dos últimos y corre su agenda. */
export function pensar(g: Partida, e: Enemigo, dt: number, ataques: Record<string, () => { dura: number; citas: [number, () => void][] }>, puede: (a: string) => boolean): void {
  const J = g.jefe; if (!J || J.en !== e) return; J.t += dt; J.muda = Math.max(0, J.muda - dt); J.agenda = J.agenda.filter((c) => { if (J.t < c.t) return true; c.f(); return false; });
  const f = N.jefe.fases.filter((x) => e.vida / e.vidaMax < x).length; if (f > J.fase) { const et = etapaDe(g, J.tramo); if (et && et < 3 && f >= et) { escapar(g); return; } J.fase = f; J.muda = N.jefe.muda; e.abierto = e.quiebre = 0; g.ev('fase', { f, p: e.centro }); g.pagar(N.jefe.luz.fase, 'jefe'); g.calma = N.jefe.luz.calma; g.soltarSol(J.tramo); g.refuerzos(J.tramo, 2 + f); }
  J.acoso = Math.max(0, J.acoso - dt * 0.9); if (J.acoso > N.jefe.acoso && J.muda <= 0) { J.acoso = 0; e.abierto = 0; const y = g.jugador.pos.y - 1; g.zona({ c: v3(e.pos.x, y, e.pos.z), r: e.radio + 6.5, alto: 3.4, aviso: 0.6, dura: 0.2, dano: 22, causa: 'pisoton' }); g.ev('sacude', { p: e.centro }); } // quien se queda pegándole sin mirar, sale volando
  if (J.t < J.dura) return; if (!J.pausa && !(J.bravo && J.fase > 1 && J.n % 2)) { J.pausa = true; const s = N.jefe.descanso * (1 - 0.15 * F0(J)); J.dura += s; e.abierto = Math.max(e.abierto, s); g.ev('jadea', { p: e.centro }); return; } J.pausa = false; const l = Object.keys(ataques).filter((a) => !J.previo.includes(a) && puede(a)), a = l.length ? g.az.de(l) : Object.keys(ataques)[0]; J.previo = [a, ...J.previo].slice(0, 2); const q = ataques[a](); J.ataque = a; J.t = 0; J.n++;
  J.dura = q.dura; J.agenda = q.citas.map(([t, h]) => ({ t, f: h })); g.ev('ataque', { a, p: e.centro });
}
const F0 = (J: Jefe): number => J.fase;
export const abanico = (g: Partida, e: Enemigo, n: number, abre: number, vel = 25, dano = 13): void => { const o = e.centro, u = unidad(resta(mas(g.jugador.centro, g.jugador.vel, 0.2), o)), a0 = Math.atan2(u.x, u.z), h = Math.hypot(u.x, u.z), cebo = g.jefe && g.jefe.fase > 0 && n > 3 ? Math.floor((n - 1) / 2) + (g.jefe.n % 2 ? 1 : -1) : -1; /* al lado de la del medio, una que no hay que devolver */ for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * abre, d = v3(Math.sin(a) * h, u.y, Math.cos(a) * h); const eje = n > 2 && i * 2 === n - 1, falsa = n > 3 && i === cebo; g.disparar({ pos: mas(o, d, e.radio), vel: por(d, vel * (eje ? 0.82 : 1)), de: 'enemigo', dano: falsa ? dano * 0.6 : dano, r: falsa ? 1.35 : eje ? 1.9 : 0.9, falsa: falsa || undefined, mal: falsa ? 'mancha' : undefined }); } g.ev('salva-jefe', { p: o }); };
export const columna = (g: Partida, y0: number, adelanto: number, r = 3, aviso = 1.05): void => { const j = g.jugador, p = mas(j.pos, j.vel, adelanto); g.zona({ c: v3(p.x, y0, p.z), r, alto: 50, aviso, dura: 0.4, dano: 17, causa: 'columna' }); };
export const cada = (n: number, ini: number, paso: number, f: (i: number) => void): [number, () => void][] => Array.from({ length: n }, (_, i) => [ini + i * paso, () => { f(i); }]);
