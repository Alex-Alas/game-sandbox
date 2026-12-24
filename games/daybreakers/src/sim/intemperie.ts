// Lo que cambia al asomarse: del otro lado del muro el reloj corre a la mitad, hay premios que adentro no se ven y algo que repta por la piedra.
import { aMundo, tramoEn, type Castillo, type Colocado } from './castillo.ts';
import type { Mente } from './mentes.ts';
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';
import { copia, dist, largo, mas, resta, v3, type V3 } from './vec.ts';

const trazos = new WeakMap<Colocado, V3[] | null>();
/** La planta de una sala en el mundo; null si no tiene un afuera. */
function trazo(c: Colocado): V3[] | null {
  let t = trazos.get(c); if (t !== undefined) return t; const v = c.vols[0], d = c.dato;
  if (d.exterior || d.encerrada || (!d.planta && c.vols.length < 2)) t = null; else if (d.planta) t = d.planta.map((p) => aMundo(c, p));
  else if (d.redondo) { const x = (v.min.x + v.max.x) / 2, z = (v.min.z + v.max.z) / 2, r = (v.max.x - v.min.x) / 2; t = Array.from({ length: 16 }, (_, k) => { const a = ((k + 0.5) / 16) * Math.PI * 2, R = r / Math.cos(Math.PI / 16); return v3(x + Math.sin(a) * R, 0, z + Math.cos(a) * R); }); }
  else t = [v3(v.min.x, 0, v.min.z), v3(v.max.x, 0, v.min.z), v3(v.max.x, 0, v.max.z), v3(v.min.x, 0, v.max.z)];
  trazos.set(c, t); return t;
}
const adentro = (t: V3[], p: V3): boolean => { let d = false; for (let i = 0, j = t.length - 1; i < t.length; j = i++) { const a = t[i], b = t[j]; if (a.z > p.z !== b.z > p.z && p.x < ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z) + a.x) d = !d; } return d; };
/** ¿Este punto está del otro lado del muro de la sala `i`? */
export function afuera(k: Castillo, i: number, p: V3): boolean { const c = k.tramos[i], t = c && trazo(c); if (!t) return false; const v = c.vols[0]; if (p.y > v.max.y - 0.5 || p.y < v.min.y - 20 || adentro(t, p)) return false; const e = tramoEn(k, p, i); return e < 0 || e === i; }
/** El punto del muro más cercano, con su normal hacia afuera y el sentido en que corre. */
export function muroDe(c: Colocado, p: V3): { q: V3; n: V3; u: V3 } | null {
  const t = trazo(c); if (!t) return null; let mejor: { q: V3; u: V3 } | null = null, m = Infinity;
  t.forEach((a, i) => { const b = t[(i + 1) % t.length], x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z), k = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.z - a.z) * z) / (l * l))), q = v3(a.x + x * k, p.y, a.z + z * k), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < m) { m = d; mejor = { q, u: v3(x / l, 0, z / l) }; } });
  const { q, u } = mejor!, n = v3(u.z, 0, -u.x); return { q, u, n: adentro(t, mas(q, n, 0.3)) ? v3(-n.x, 0, -n.z) : n };
}
/** Cada cuadro: si se cruzó el muro, y quién sale a recibir. */
export function asomarse(g: Partida, dt: number): void {
  const F = g.intemperie, E = N.intemperie, j = g.jugador, es = afuera(g.castillo, g.tramo, j.centro); F.cambia = es === F.si ? 0 : F.cambia + dt; if (F.cambia > (es ? E.sale : E.entra)) { F.si = es; F.cambia = F.t = 0; g.ev(es ? 'afuera' : 'adentro', { p: j.centro }); } F.t += dt;
  if (!F.si) { if (F.t > E.olvida) for (const e of g.enemigos) if (e.k === 'guiverno') { F.vistos.delete(e.tramo); e.vida = 0; g.enemigos = g.enemigos.filter((x) => x !== e); g.ev('se-va', { id: e.id, p: e.centro }); } return; } // adentro no entra: se cansa y se va
  const c = g.castillo.tramos[g.tramo]; if (!g.conEnemigos || g.eco || F.t < E.tarda || c.paso < E.desde || F.vistos.has(g.tramo)) return; F.vistos.add(g.tramo);
  for (let k = 0; k < (c.paso >= E.dos ? 2 : 1); k++) { const m = muroDe(c, j.pos)!, w = muroDe(c, mas(m.q, m.u, (k ? -1 : 1) * N.guiverno.lejos * 1.6))!; g.nacer('guiverno', mas(v3(w.q.x, Math.min(c.vols[0].max.y - 2, j.pos.y + N.guiverno.altura + 2), w.q.z), w.n, 1.2), g.tramo); }
}

/** El guiverno: siempre un poco más arriba que uno, pegado al muro. No persigue: quema la cornisa donde estás parado. Si se lo aturde, se suelta. */
export const guiverno: Mente = (e, g, dt, d) => {
  const E = N.guiverno, j = g.jugador, c = g.castillo.tramos[e.tramo], a = c && muroDe(c, j.pos); if (!a) return;
  if (e.estado === 'aturdido') { e.aviso = 0; e.cuerpo(g, dt); if (e.pos.y < j.pos.y - 34) g.golpear(e, 9999, 'peligro', v3(0, -1)); return; }
  const w = muroDe(c, mas(a.q, a.u, E.lejos * e.lado))!, aca = muroDe(c, e.pos)!, y = Math.min(c.vols[0].max.y - 1.6, j.pos.y + E.altura), quiere = mas(v3(w.q.x, y, w.q.z), w.n, 1.15), lejos = dist(quiere, e.pos) > 5; e.yaw = Math.atan2(aca.n.x, aca.n.z);
  e.volar(g, lejos ? mas(quiere, aca.n, 2.6) : quiere, e.estado === 'prepara' ? 0.5 : E.velocidad * g.ritmo, dt, 4);
  if (e.estado === 'sigue') {
    e.aviso = 0; e.blanco = copia(j.centro); if (!g.intemperie.si || e.t < E.espera || largo(d) > E.alcance) return; const q = g.mundo.rayo(v3(j.pos.x, j.pos.y + 0.5, j.pos.z), v3(0, -1, 0), 2.2)?.p; if (!q || !g.turnoDeTiro()) return;
    e.pasa('prepara'); e.blanco = q; g.ev('chilla', { p: e.centro }); g.zona({ c: q, r: E.radio, alto: 2.6, aviso: E.carga + E.vuela, dura: 0.15, dano: E.dano, causa: 'guiverno' }); g.zona({ c: q, r: E.radio * 0.9, alto: 1.2, aviso: E.carga + E.vuela + 0.15, dura: E.fuego, dano: E.danoFuego, causa: 'fuego', cada: 0.6 });
  } else { e.aviso = Math.min(1, e.t / E.carga); if (e.t > E.carga) { g.ev('mortero', { p: mas(e.centro, resta(e.blanco, e.centro), 0.12), a: e.blanco, t: E.vuela }); e.lado = -e.lado; e.pasa('sigue'); } }
};
