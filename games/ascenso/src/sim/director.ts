// Director de oleadas: gasta créditos en grupos de hasta cuatro, más cuanto más arriba y más tarde.
// En las salas grandes cierra la salida hasta limpiarlas; en los demás tramos los enemigos solo estorban el paso.
import { Azar } from './azar.ts';
import { VOLADOR, type Clave, type Elite } from './enemigos.ts';
import { llamarJefe } from './jefes.ts';
import { N } from './numeros.ts';
import { sembrar } from './objetos.ts';
import type { Puesto, Region } from './obra.ts';
import type { Partida } from './partida.ts';
import { dist, type V3 } from './vec.ts';

interface Carta { k: Clave; costo: number; grupo: number; desde: number; peso: number; lugar: Puesto['k']; /** Sin esto sale en todas las regiones. */ regiones?: Region[] }
export const CARTAS: Carta[] = [
  { k: 'enjambre', costo: 1.2, grupo: 4, desde: 0, peso: 5, lugar: 'suelo' }, { k: 'tirador', costo: 2.4, grupo: 2, desde: 1, peso: 3, lugar: 'percha' },
  { k: 'vigia', costo: 3.4, grupo: 1, desde: 4, peso: 2, lugar: 'aire' }, { k: 'guardian', costo: 5.5, grupo: 1, desde: 3, peso: 2, lugar: 'suelo' },
  { k: 'zarza', costo: 2.8, grupo: 1, desde: 5, peso: 2, lugar: 'suelo' }, { k: 'plomada', costo: 3.4, grupo: 1, desde: 7, peso: 2, lugar: 'aire' },
  { k: 'arpia', costo: 2.6, grupo: 2, desde: 9, peso: 2.4, lugar: 'aire' }, { k: 'mortero', costo: 3, grupo: 1, desde: 11, peso: 2, lugar: 'percha' },
  { k: 'muela', costo: 3, grupo: 1, desde: 6, peso: 2.2, lugar: 'suelo' }, { k: 'devana', costo: 3.2, grupo: 1, desde: 8, peso: 1.8, lugar: 'aire' },
  { k: 'anguila', costo: 2.2, grupo: 2, desde: 0, peso: 4.5, lugar: 'agua', regiones: ['temple'] }, { k: 'rondana', costo: 2.8, grupo: 1, desde: 0, peso: 3, lugar: 'riel', regiones: ['temple', 'filo'] },
];
/** Puestos con piso, donde sirve parar a cualquiera. */
export const firme = (p: Puesto): boolean => p.k === 'suelo' || p.k === 'percha';
/** Una sala cerrada distinta: muchas herramientas flojas, dos élites solas o el piso lleno de calderos. */
export type Evento = 'horda' | 'duelo' | 'polvorin';
export class Director {
  az: Azar; vistos = new Set<number>(); limpios = new Set<number>();
  encuentro: { tramo: number; cierre: boolean; ola: number; olas: number; creditos: number; t: number; quieto: number; evento: Evento | null } | null = null;
  constructor(semilla: number) { this.az = new Azar(semilla * 31 + 5); }
  creditos(g: Partida, i: number): number { const c = g.castillo.tramos[i], D = N.director; return (D.base + D.porTramo * c.paso + (D.porMinuto * g.t) / 60) * (c.id.startsWith('arena') ? D.arena : c.dato.cierre ? D.sala : 1) * (c.paso === 0 ? 0.5 : c.paso < 4 ? 0.8 : 1) * g.dif.creditos; }
  entrar(g: Partida, i: number): void {
    if (this.vistos.has(i)) return; this.vistos.add(i); const c = g.castillo.tramos[i], cierre = c.dato.cierre; if (this.encuentro?.cierre) this.abrir(g, this.encuentro.tramo);
    if (!g.conEnemigos) { this.limpios.add(i); return; }
    const olas = c.id.startsWith('arena') ? 3 : cierre ? 4 : c.paso === 0 || c.id === 'cima' ? 1 : 2; this.encuentro = { tramo: i, cierre, ola: 0, olas, creditos: this.creditos(g, i) / olas, t: N.director.oleada - 0.35, quieto: 0, evento: cierre ? this.sortear(g, i) : null };
    const ev = this.encuentro.evento; if (ev === 'duelo') this.encuentro.olas = 1; if (c.id !== 'cima') sembrar(g, i, ev === 'polvorin' ? 7 : cierre ? 3 : g.azCaldero.sig() < 0.6 ? 1 : 0); if (c.id !== 'cima') { if (cierre && c.paso > 1 && ev !== 'polvorin' && g.azCaldero.sig() < 0.65) sembrar(g, i, 1, 'gong'); sembrar(g, i, cierre ? 3 : 5, 'tinaja'); }
    if (cierre) { for (const p of g.lev.puertas) if (p.tramo === i) p.solido.on = true; g.ev('encierro', { tramo: i, olas: this.encuentro.olas }); if (ev) g.ev('evento', { k: ev }); }
  }
  private sortear(g: Partida, i: number): Evento | null { const c = g.castillo.tramos[i], E = N.evento, az = g.azCaldero; if (c.id.startsWith('arena') || c.paso < E.desde || az.sig() > E.prob) return null; return az.de<Evento>(['horda', 'duelo', 'polvorin']); }
  /** Dos élites distintas y nada más: la sala entera para ellas. */
  private duelo(g: Partida, i: number): void {
    const paso = g.castillo.tramos[i].paso * (g.infinito ? 1.8 : 1), l = this.az.baraja(g.lev.puestos[i].filter((p) => firme(p) && dist(p.p, g.jugador.pos) > 9)), ks = this.az.baraja((['guardian', 'tirador', 'mortero', 'zarza', 'plomada', 'muela'] as Clave[]).filter((k) => CARTAS.find((c) => c.k === k)!.desde <= Math.max(5, paso)));
    for (let n = 0; n < Math.min(2, l.length, ks.length); n++) g.nacer(ks[n], l[n].p, i, (1 + this.az.entero(3)) as Elite, g.vidaEnemigo * 1.25);
  }
  private horda(g: Partida, i: number): void { const l = this.az.baraja(g.lev.puestos[i].filter((p) => p.k === 'suelo' && dist(p.p, g.jugador.pos) > 9)); if (!l.length) return; for (let n = 0; n < N.evento.hordaN; n++) { const p = l[n % l.length].p, a = n * 2.1; g.nacer('enjambre', { x: p.x + Math.cos(a) * 1.4, y: p.y + 0.05, z: p.z + Math.sin(a) * 1.4 }, i, 0, g.vidaEnemigo * N.evento.horda); } }
  private abrir(g: Partida, i: number): void { for (const p of g.lev.puertas) if (p.tramo === i) p.solido.on = false; }
  tick(g: Partida, dt: number): void {
    const q = this.encuentro; if (!q) return; q.t += dt; q.quieto += dt; const vivos = g.rivales.filter((e) => e.tramo === q.tramo).length;
    if (q.ola < q.olas && q.t > N.director.oleada && vivos <= (q.ola ? (q.evento === 'horda' ? 3 : 1) : 99)) { q.ola++; q.t = 0; q.quieto = 0; if (q.ola === q.olas && g.castillo.tramos[q.tramo].id.startsWith('arena')) llamarJefe(g, q.tramo); else if (q.evento === 'duelo') this.duelo(g, q.tramo); else if (q.evento === 'horda') this.horda(g, q.tramo); else this.oleada(g, q.tramo, q.creditos); if (q.ola > 1 && q.cierre) sembrar(g, q.tramo, q.evento === 'polvorin' ? 4 : 1); g.ev('oleada', { n: q.ola, de: q.olas }); return; }
    if (q.t < 0.5) return;
    if (vivos === 0 && q.ola >= q.olas) { this.limpios.add(q.tramo); this.encuentro = null; if (q.cierre) { this.abrir(g, q.tramo); g.sumarReloj(N.reloj.sala); if (q.evento === 'duelo') g.ofrecer('rama'); g.ev('sala-limpia', { tramo: q.tramo, premio: g.castillo.tramos[q.tramo].id.startsWith('arena') ? 'region' : 'sala' }); } return; }
    if (q.cierre && q.quieto > N.director.atasco) { // nadie espera a un enemigo perdido: vuelve cerca del jugador, y la anguila que no sube queda varada en lo seco; la rondana que no llega se descarrila sola
      q.quieto = 0; const todos = g.lev.puestos[q.tramo].filter((p) => firme(p) || p.k === 'aire'), aire = todos.filter((p) => dist(p.p, g.jugador.pos) > 9), cerca = (aire.length ? aire : todos.slice()).sort((a, b) => dist(a.p, g.jugador.pos) - dist(b.p, g.jugador.pos));
      for (const [i, e] of g.rivales.filter((x) => x.tramo === q.tramo).entries()) if (e.k === 'rondana' && dist(e.pos, g.jugador.pos) > 14) g.golpear(e, 1e6, 'peligro', { x: 0, y: -1, z: 0 }); else if (e.k === 'anguila' && !e.enSuelo && (dist(e.pos, g.jugador.pos) > 14 || !g.mundo.libre(e.centro, g.jugador.centro))) { const p = cerca.find(firme); if (p) { e.pos = { ...p.p, y: p.p.y + 0.6 }; e.pasa('aturdido'); e.arriba = -9; g.ev('aparece', { p: e.pos }); } } else if (!e.jefe && e.k !== 'anguila' && e.k !== 'rondana' && (!(VOLADOR.has(e.k) && dist(e.pos, g.jugador.pos) < 45) && dist(e.pos, g.jugador.pos) > 14 || !g.mundo.libre(e.centro, g.jugador.centro))) { const p = cerca[Math.min(cerca.length - 1, i % 4)]; e.pos = { ...p.p, y: p.p.y + 0.1 }; e.vel = { x: 0, y: 0, z: 0 }; e.estado = 'nace'; e.t = 0; g.ev('aparece', { p: e.pos }); }
    }
  }
  avisarMuerte(): void { if (this.encuentro) this.encuentro.quieto = 0; }
  /** Un grupo suelto de rebabas, para las fases de un jefe. */
  grupo(g: Partida, i: number, n: number): void { const l = this.az.baraja(g.lev.puestos[i].filter((p) => p.k === 'suelo' && dist(p.p, g.jugador.pos) > N.director.lejos)); for (let k = 0; k < Math.min(n, l.length); k++) g.nacer('enjambre', l[k].p, i, this.elite(g)); }
  private elite(g: Partida): Elite { const E = N.elite, p = g.paso - E.desde; return p < 0 || this.az.sig() > Math.min(E.max, E.prob + p * E.porPaso) ? 0 : ((1 + this.az.entero(3)) as Elite); }
  /** Olvida lo que pasó en tramos que ya no existen. */
  olvidar(fuera: ReadonlySet<number>): void { for (const i of fuera) { this.vistos.delete(i); this.limpios.delete(i); } if (this.encuentro && fuera.has(this.encuentro.tramo)) this.encuentro = null; }
  private oleada(g: Partida, i: number, creditos: number): void {
    const region = g.castillo.tramos[i].region, paso = g.castillo.tramos[i].paso * (g.infinito ? 1.8 : 1), puestos = g.lev.puestos[i], usados = new Set<V3>(); let c = creditos, grupos = 0;
    const lugar = (k: Carta['lugar']): V3 | null => { let l = this.az.baraja(puestos.filter((p) => p.k === k && !usados.has(p.p) && dist(p.p, g.jugador.pos) > N.director.lejos)); if (!l.length) l = puestos.filter((p) => !usados.has(p.p) && dist(p.p, g.jugador.pos) > N.director.lejos && (k === 'suelo' || k === 'percha' ? firme(p) : p.k === k)); const p = l.sort((a, b) => Math.abs(dist(a.p, g.jugador.pos) - 20) - Math.abs(dist(b.p, g.jugador.pos) - 20) + (this.az.sig() - 0.5) * 16)[0]; if (!p) return null; usados.add(p.p); return p.p; };
    while (c > 1 && grupos < 7 && g.rivales.length < N.director.vivos) {
      const ops = CARTAS.filter((k) => k.desde <= paso && k.costo <= c && (!k.regiones || k.regiones.includes(region)) && puestos.some((p) => p.k === k.lugar)); if (!ops.length) break; let r = this.az.sig() * ops.reduce((a, o) => a + o.peso, 0); const carta = ops.find((o) => (r -= o.peso) <= 0) ?? ops[0]; grupos++;
      const p0 = lugar(carta.lugar); if (!p0) { c -= 1; continue; }
      const n = Math.min(carta.grupo, Math.floor(c / carta.costo), N.director.vivos - g.rivales.length); for (let k = 0; k < n; k++) { const p = carta.k === 'enjambre' ? { x: p0.x + Math.cos(k * 2.1) * (k ? 1.3 : 0), y: p0.y + 0.05, z: p0.z + Math.sin(k * 2.1) * (k ? 1.3 : 0) } : (k ? lugar(carta.lugar) : p0); if (!p) break; const el = k === 0 && c > carta.costo * 1.8 ? this.elite(g) : 0; c -= carta.costo * (el ? 1.8 : 1); g.nacer(carta.k, p, i, el); }
    }
  }
}
