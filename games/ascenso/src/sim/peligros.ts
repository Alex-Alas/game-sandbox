// Peligros del castillo. Los que se mueven son función pura del reloj del mundo: misma hora, misma posición.
import type { Peligro } from './castillo.ts';
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';
import { largo, lim, mas, por, punto, resta, unidad, v3, type V3 } from './vec.ts';
import type { Caja3 } from './obra.ts';

export const dentro = (b: Caja3, p: V3, m = 0): boolean => p.x > b.min.x - m && p.x < b.max.x + m && p.y > b.min.y - m && p.y < b.max.y + m && p.z > b.min.z - m && p.z < b.max.z + m;
/** Altura de una prensa sobre su golpe (0 abajo) y cuánto avisa (0..1). Arriba casi todo el ciclo, cae de golpe, descansa y sube. */
export function prensaEn(t: number, periodo: number, fase: number, rec: number): { y: number; baja: boolean; avisa: number } {
  const f = (((t / periodo + fase) % 1) + 1) % 1;
  if (f < 0.5) return { y: rec, baja: false, avisa: Math.max(0, (f - 0.28) / 0.22) };
  if (f < 0.56) { const k = (f - 0.5) / 0.06; return { y: rec * (1 - k * k), baja: true, avisa: 1 }; }
  if (f < 0.7) return { y: 0, baja: false, avisa: 0 };
  const k = (f - 0.7) / 0.3; return { y: rec * k * k * (3 - 2 * k), baja: false, avisa: 0 };
}
export const anguloDe = (t: number, vel: number, fase: number, vaiven: number): number => (vaiven ? Math.sin(t * vel + fase) * vaiven : t * vel + fase);

/** Mueve sólidos y puntas a la hora dada. Se llama antes que a los cuerpos. */
export function moverPeligros(ps: Peligro[], t: number, dt: number): void {
  for (const p of ps) {
    if (p.t === 'prensa') { const a = prensaEn(t, p.periodo, p.fase, p.recorrido), y = p.c.y + a.y; p.baja = a.baja; p.avisa = a.avisa; p.y = a.y; p.solido!.vel.y = dt > 0 ? (y - p.solido!.c.y) / dt : 0; p.solido!.c.y = y; }
    else if (p.t === 'cuchilla') { const a = anguloDe(t, p.vel, p.fase, p.vaiven); p.punta = mas(mas(p.c, p.u, Math.sin(a) * p.largo), p.w, Math.cos(a) * p.largo); }
    else if (p.t === 'fragil') {
      if (p.rota > 0) { p.rota -= dt; if (p.rota <= 0) { p.rota = 0; p.pisada = 0; p.solido!.on = true; } }
      else if (p.pisada > 0) { p.pisada += dt; if (p.pisada > N.peligro.fragilDura) { p.rota = N.peligro.fragilVuelve; p.solido!.on = false; } }
    }
  }
}
/** Distancia de un punto a un segmento, y el punto más cercano. */
export function aSegmento(p: V3, a: V3, b: V3): { d: number; q: V3 } { const u = resta(b, a), t = lim(punto(resta(p, a), u) / Math.max(1e-9, punto(u, u)), 0, 1), q = mas(a, u, t); return { d: largo(resta(p, q)), q }; }

interface Cuerpo { pos: V3; vel: V3; radio: number; alto: number }
const soplar = (c: Cuerpo, p: Extract<Peligro, { t: 'viento' }>, dt: number, peso: number): boolean => {
  if (!dentro(p.caja, v3(c.pos.x, c.pos.y + 0.6, c.pos.z))) return false;
  const v = punto(c.vel, p.dir); if (v < p.vel) c.vel = mas(c.vel, p.dir, Math.min((N.peligro.viento * dt) / peso, p.vel - v)); if (p.dir.y > 0.5) c.vel.y += N.aire.gravedad * dt; return true;
};

/** Aplica los peligros cercanos al jugador y a los enemigos. */
export function sufrir(g: Partida, ps: Peligro[], dt: number): void {
  const j = g.jugador; j.empujado = false;
  for (const p of ps) {
    switch (p.t) {
      case 'viento':
        if (!g.clase.ocupa && soplar(j, p, dt, 1) && p.dir.y > 0.5 && p.vel > 0) { j.empujado = true; j.enSuelo = false; }
        for (const e of g.enemigos) if (e.k !== 'guardian') soplar(e, p, dt, 1.4);
        break;
      case 'fundido':
        if (dentro(p.caja, v3(j.pos.x, j.pos.y + 0.05, j.pos.z), 0.1) && j.vel.y <= 1) { g.herir(N.peligro.fundido, null, 'fundido', true); j.lanzar(v3(j.vel.x, N.peligro.rebote, j.vel.z)); j.recargarAire(); j.aguante = Math.max(1, j.aguante); g.ev('quema', { p: { ...j.pos } }); }
        for (const e of g.enemigos) if (e.quema <= 0 && dentro(p.caja, v3(e.pos.x, e.pos.y + 0.05, e.pos.z), 0.1)) { e.quema = N.peligro.fundidoCada; g.ev('quema', { p: { ...e.pos } }); g.golpear(e, N.peligro.fundidoEnemigo, 'peligro', v3(0, 1, 0)); e.vel.y = 9; }
        break;
      case 'vacio':
        if (dentro(p.caja, v3(j.pos.x, j.pos.y + 0.5, j.pos.z))) g.caer();
        for (const e of g.enemigos) if (dentro(p.caja, e.pos)) g.golpear(e, 9999, 'peligro', v3(0, -1, 0));
        break;
      case 'prensa': {
        const toca = (c: Cuerpo): boolean => Math.abs(c.pos.x - p.c.x) < p.h.x + c.radio && Math.abs(c.pos.z - p.c.z) < p.h.z + c.radio && c.pos.y + c.alto > p.c.y + p.y - p.h.y && c.pos.y < p.c.y + p.y - p.h.y + 0.6;
        const sacar = (c: Cuerpo): void => { // se sale por el lado corto, que siempre da al camino
          if (p.h.x < p.h.z) c.pos.x = p.c.x + (Math.sign(c.pos.x - p.c.x) || 1) * (p.h.x + c.radio + 0.03); else c.pos.z = p.c.z + (Math.sign(c.pos.z - p.c.z) || 1) * (p.h.z + c.radio + 0.03);
        };
        if (!p.baja && p.y > 1.9) break;
        if (toca(j)) { if (p.baja) g.herir(N.peligro.prensa, null, 'prensa'); sacar(j); }
        for (const e of g.enemigos) if (toca(e)) { if (p.baja) g.golpear(e, N.peligro.prensaEnemigo, 'peligro', v3(0, -1, 0)); sacar(e); }
        break;
      }
      case 'cuchilla': {
        const filo = (c: Cuerpo): boolean => aSegmento(v3(c.pos.x, c.pos.y + c.alto * 0.5, c.pos.z), p.c, p.punta).d < c.radio + 0.45 || aSegmento(v3(c.pos.x, c.pos.y + 0.4, c.pos.z), p.c, p.punta).d < c.radio + 0.35;
        if (j.gracia <= 0 && filo(j)) { const d = unidad(resta(j.centro, aSegmento(j.centro, p.c, p.punta).q)); g.herir(N.peligro.cuchilla, null, 'cuchilla'); j.lanzar(v3(j.vel.x * 0.4 + d.x * 7, 6, j.vel.z * 0.4 + d.z * 7)); }
        for (const e of g.enemigos) if (e.quema <= 0 && filo(e)) { e.quema = 0.5; g.golpear(e, N.peligro.cuchillaEnemigo, 'peligro', unidad(por(p.u, 1))); }
        break;
      }
      case 'fragil': if (!p.pisada && ((j.enSuelo && j.pisado === p.solido) || g.enemigos.some((e) => e.enSuelo && e.pisado === p.solido && e.k === 'guardian'))) { p.pisada = 0.001; g.ev('cruje', { p: p.c }); } break;
    }
  }
}
