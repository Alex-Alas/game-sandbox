// Zonas: todo ataque de área avisado. Un cilindro (disco fino, columna o capa entera) o una barra que barre.
// Primero se dibujan, después queman. Las usan enemigos y jefes; así todos avisan igual.
import type { Partida } from './partida.ts';
import { distH, lim, mas, resta, unidadH, v3, type V3 } from './vec.ts';

export interface Zona {
  id: number; c: V3; r: number; alto: number; aviso: number; dura: number; dano: number; causa: string; t: number; dio: number;
  /** Segundos entre golpes mientras está encendida; sin esto pega una sola vez. */ cada?: number;
  /** Persigue al jugador a esta velocidad mientras avisa (y después, si `siempre`). */ sigue?: number; siempre?: boolean; /** Copia la altura del jugador hasta trabarse. */ nivel?: number;
  /** Solo una franja: rumbo `a`, y desde dónde hasta dónde se cuenta sobre él. Con `de: 0` es medio lugar. */ corte?: { a: number; de: number; a2: number };
  /** Viento: tira hacia el centro (o empuja, si es negativo), a la altura que sea, y no lastima. */ tira?: number;
  /** Barra: ángulo, giro por segundo y brazos. */ barra?: { a: number; giro: number; brazos: number };
}
export type ZonaNueva = Omit<Zona, 'id' | 't' | 'dio'>;
export const encendida = (z: Zona): boolean => z.t >= z.aviso;
/** ¿Está el cuerpo del jugador dentro de la zona? */
export function toca(z: Zona, p: V3, alto: number): boolean {
  if (p.y > z.c.y + z.alto || p.y + alto < z.c.y) return false; const l = distH(p, z.c); if (l > z.r + 0.3) return false; if (z.corte) { const q = (p.x - z.c.x) * Math.sin(z.corte.a) + (p.z - z.c.z) * Math.cos(z.corte.a); if (q < z.corte.de || q > z.corte.a2) return false; } if (!z.barra) return true; if (l < 0.8) return true;
  const a = Math.atan2(p.x - z.c.x, p.z - z.c.z), paso = (Math.PI * 2) / z.barra.brazos; let d = (a - z.barra.a) % paso; if (d < 0) d += paso; d = Math.min(d, paso - d); return Math.sin(Math.min(d, 1.57)) * l < 0.85 && d < 1.57;
}
export function moverZonas(g: Partida, dt: number): void {
  const j = g.jugador;
  for (const z of g.zonas) {
    const antes = z.t; z.t += dt; const on = encendida(z); if (z.barra) z.barra.a += z.barra.giro * dt * (on ? 1 : 0.25);
    if (z.sigue && (z.siempre || z.t < z.aviso * 0.72)) { const u = resta(j.pos, z.c), l = distH(j.pos, z.c), q = Math.min(l, z.sigue * dt); if (l > 0.05) { const h = unidadH(u); z.c = mas(z.c, h, q); } }
    if (z.nivel !== undefined && z.t < z.aviso * 0.7) z.c.y += lim(j.pos.y + z.nivel - z.c.y, -14 * dt, 14 * dt);
    if (!on) continue; if (antes < z.aviso) g.ev('zona', { p: z.c, r: z.r, causa: z.causa }); if (z.tira) { const l = distH(j.pos, z.c); if (l > 1.5 && l < z.r) { const u = unidadH(resta(z.c, j.pos)); j.vel = mas(j.vel, u, z.tira * dt * (j.enSuelo ? 1.6 : 1)); } continue; } z.dio -= dt; if (z.dio > 0 || !toca(z, j.pos, j.alto)) continue;
    if (g.herir(z.dano, z.alto > 6 || z.barra ? null : z.c, z.causa)) { if (z.causa === 'pisoton' && !g.clase.ocupa) { const h = unidadH(resta(j.pos, z.c)); j.lanzar(v3(h.x * 16, 7, h.z * 16)); } z.dio = z.cada ?? 99; }
  }
  g.zonas = g.zonas.filter((z) => z.t < z.aviso + z.dura);
}
