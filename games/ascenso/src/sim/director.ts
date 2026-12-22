// Director de oleadas: gasta créditos en grupos de hasta cuatro, más cuanto más arriba y más tarde.
// En las salas grandes cierra la salida hasta limpiarlas; en los demás tramos los enemigos solo estorban el paso.
import { Azar } from './azar.ts';
import type { Clave } from './enemigos.ts';
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';
import { dist, type V3 } from './vec.ts';

interface Carta { k: Clave; costo: number; grupo: number; desde: number; peso: number; lugar: 'suelo' | 'percha' | 'aire' }
export const CARTAS: Carta[] = [
  { k: 'enjambre', costo: 1.2, grupo: 4, desde: 0, peso: 5, lugar: 'suelo' }, { k: 'tirador', costo: 2.4, grupo: 2, desde: 1, peso: 3, lugar: 'percha' },
  { k: 'vigia', costo: 3.4, grupo: 1, desde: 4, peso: 2, lugar: 'aire' }, { k: 'guardian', costo: 5.5, grupo: 1, desde: 3, peso: 2, lugar: 'suelo' },
];
export class Director {
  az: Azar; vistos = new Set<number>(); limpios = new Set<number>();
  encuentro: { tramo: number; cierre: boolean; ola: number; olas: number; creditos: number; t: number; quieto: number } | null = null;
  constructor(semilla: number) { this.az = new Azar(semilla * 31 + 5); }
  creditos(g: Partida, i: number): number { const c = g.castillo.tramos[i], D = N.director; return (D.base + D.porTramo * c.paso + (D.porMinuto * g.t) / 60) * (c.id.startsWith('arena') ? D.arena : c.dato.cierre ? D.sala : 1) * (c.paso === 0 ? 0.55 : 1); }
  entrar(g: Partida, i: number): void {
    if (this.vistos.has(i)) return; this.vistos.add(i); const c = g.castillo.tramos[i], cierre = c.dato.cierre; if (this.encuentro?.cierre) this.abrir(g, this.encuentro.tramo);
    if (!g.conEnemigos) { this.limpios.add(i); return; }
    const olas = c.id.startsWith('arena') ? 3 : cierre ? 2 : 1; this.encuentro = { tramo: i, cierre, ola: 0, olas, creditos: this.creditos(g, i) / olas, t: N.director.oleada - 0.35, quieto: 0 };
    if (cierre) { for (const p of g.lev.puertas) if (p.tramo === i) p.solido.on = true; g.ev('encierro', { tramo: i, olas }); }
  }
  private abrir(g: Partida, i: number): void { for (const p of g.lev.puertas) if (p.tramo === i) p.solido.on = false; }
  tick(g: Partida, dt: number): void {
    const q = this.encuentro; if (!q) return; q.t += dt; q.quieto += dt; const vivos = g.enemigos.filter((e) => e.tramo === q.tramo).length;
    if (q.ola < q.olas && q.t > N.director.oleada && vivos <= (q.ola ? 1 : 99)) { q.ola++; q.t = 0; q.quieto = 0; this.oleada(g, q.tramo, q.creditos); g.ev('oleada', { n: q.ola, de: q.olas }); return; }
    if (q.t < 0.5) return;
    if (vivos === 0 && q.ola >= q.olas) { this.limpios.add(q.tramo); this.encuentro = null; if (q.cierre) { this.abrir(g, q.tramo); g.sumarReloj(N.reloj.sala); g.ev('sala-limpia', { tramo: q.tramo, premio: g.castillo.tramos[q.tramo].id.startsWith('arena') ? 'region' : 'sala' }); } return; }
    if (q.cierre && q.quieto > N.director.atasco) { // nadie espera a un enemigo perdido: vuelve cerca del jugador
      q.quieto = 0; const todos = g.lev.puestos[q.tramo], aire = todos.filter((p) => dist(p.p, g.jugador.pos) > 9), cerca = (aire.length ? aire : todos.slice()).sort((a, b) => dist(a.p, g.jugador.pos) - dist(b.p, g.jugador.pos));
      for (const [i, e] of g.enemigos.filter((x) => x.tramo === q.tramo).entries()) if (dist(e.pos, g.jugador.pos) > 14 || !g.mundo.libre(e.centro, g.jugador.centro)) { const p = cerca[Math.min(cerca.length - 1, i % 4)]; e.pos = { ...p.p, y: p.p.y + 0.1 }; e.vel = { x: 0, y: 0, z: 0 }; e.estado = 'nace'; e.t = 0; g.ev('aparece', { p: e.pos }); }
    }
  }
  avisarMuerte(): void { if (this.encuentro) this.encuentro.quieto = 0; }
  private oleada(g: Partida, i: number, creditos: number): void {
    const paso = g.castillo.tramos[i].paso, puestos = g.lev.puestos[i], usados = new Set<V3>(); let c = creditos, grupos = 0;
    const lugar = (k: Carta['lugar']): V3 | null => { let l = this.az.baraja(puestos.filter((p) => p.k === k && !usados.has(p.p) && dist(p.p, g.jugador.pos) > N.director.lejos)); if (!l.length) l = puestos.filter((p) => !usados.has(p.p) && dist(p.p, g.jugador.pos) > N.director.lejos && (k !== 'aire' || p.k === 'aire')); const p = l.sort((a, b) => Math.abs(dist(a.p, g.jugador.pos) - 20) - Math.abs(dist(b.p, g.jugador.pos) - 20) + (this.az.sig() - 0.5) * 16)[0]; if (!p) return null; usados.add(p.p); return p.p; };
    while (c > 1 && grupos < 7 && g.enemigos.length < N.director.vivos) {
      const ops = CARTAS.filter((k) => k.desde <= paso && k.costo <= c && puestos.some((p) => p.k === k.lugar)); if (!ops.length) break; let r = this.az.sig() * ops.reduce((a, o) => a + o.peso, 0); const carta = ops.find((o) => (r -= o.peso) <= 0) ?? ops[0]; grupos++;
      const p0 = lugar(carta.lugar); if (!p0) { c -= 1; continue; }
      const n = Math.min(carta.grupo, Math.floor(c / carta.costo), N.director.vivos - g.enemigos.length); for (let k = 0; k < n; k++) { const p = carta.k === 'enjambre' ? { x: p0.x + Math.cos(k * 2.1) * (k ? 1.3 : 0), y: p0.y + 0.05, z: p0.z + Math.sin(k * 2.1) * (k ? 1.3 : 0) } : (k ? lugar(carta.lugar) : p0); if (!p) break; c -= carta.costo; g.nacer(carta.k, p, i); }
    }
  }
}
