// Director de oleadas: gasta créditos en grupos de hasta cuatro, más cuanto más arriba y más tarde.
// En las salas grandes cierra la salida hasta limpiarlas; en los demás tramos los enemigos solo estorban el paso.
import { abrirActo, ACTOS, lucir, PARTE, PIEZA } from './actos.ts';
import { Azar } from './azar.ts';
import { VOLADOR, type Clave, type Elite } from './enemigos.ts';
import { llamarJefe } from './jefes.ts';
import { N } from './numeros.ts';
import { sembrar } from './objetos.ts';
import type { Puesto, Region } from './obra.ts';
import { cobrarPlanchas } from './grabados.ts';
import { cobrar } from './presagio.ts';
import type { Partida } from './partida.ts';
import { encerrar } from './presos.ts';
import { CAPOS, EVENTOS, soltarRatero, toca, type Evento } from './raros.ts';
import { REGLA, type LienzoId } from './lienzos.ts';
import { dist, type V3 } from './vec.ts';

interface Carta { k: Clave; costo: number; grupo: number; desde: number; peso: number; lugar: Puesto['k']; /** Sin esto sale en todas las regiones. */ regiones?: Region[]; /** Los de un solo mundo o de unos pocos. */ mundos?: LienzoId[] }
export const CARTAS: Carta[] = [
  { k: 'enjambre', costo: 1.2, grupo: 4, desde: 0, peso: 5, lugar: 'suelo' }, { k: 'tirador', costo: 2.4, grupo: 2, desde: 1, peso: 3, lugar: 'percha' },
  { k: 'vigia', costo: 3.4, grupo: 1, desde: 4, peso: 2, lugar: 'aire' }, { k: 'guardian', costo: 5.5, grupo: 1, desde: 3, peso: 2, lugar: 'suelo' },
  { k: 'zarza', costo: 2.8, grupo: 1, desde: 5, peso: 2, lugar: 'suelo' }, { k: 'plomada', costo: 3.4, grupo: 1, desde: 7, peso: 2, lugar: 'aire' },
  { k: 'arpia', costo: 2.6, grupo: 2, desde: 9, peso: 2.4, lugar: 'aire' }, { k: 'mortero', costo: 3, grupo: 1, desde: 11, peso: 2, lugar: 'percha' },
  { k: 'desvelado', costo: 2.4, grupo: 2, desde: 3, peso: 2.8, lugar: 'suelo' }, { k: 'coro', costo: 3.4, grupo: 1, desde: 7, peso: 2, lugar: 'suelo' }, { k: 'nodriza', costo: 5, grupo: 1, desde: 12, peso: 1.6, lugar: 'suelo' },
  { k: 'muela', costo: 3, grupo: 1, desde: 6, peso: 2.2, lugar: 'suelo' }, { k: 'devana', costo: 3.2, grupo: 1, desde: 8, peso: 1.8, lugar: 'aire' },
  { k: 'alfil', costo: 2.8, grupo: 2, desde: 1, peso: 4, lugar: 'suelo', mundos: ['damero', 'sol'] }, { k: 'tintero', costo: 3, grupo: 2, desde: 1, peso: 4, lugar: 'suelo', mundos: ['tinta', 'taller'] },
  { k: 'estatica', costo: 2.8, grupo: 2, desde: 1, peso: 4, lugar: 'aire', mundos: ['ps1', 'medianoche'] }, { k: 'sahumador', costo: 3.2, grupo: 1, desde: 1, peso: 4, lugar: 'suelo', mundos: ['roja', 'crepusculo'] },
  { k: 'rezagado', costo: 2.8, grupo: 1, desde: 1, peso: 3.5, lugar: 'suelo', mundos: ['medianoche', 'crepusculo'] }, { k: 'seta', costo: 2.6, grupo: 2, desde: 1, peso: 4, lugar: 'suelo', mundos: ['cuento', 'verde'] },
  { k: 'armazon', costo: 2.6, grupo: 3, desde: 1, peso: 4, lugar: 'suelo', mundos: ['maqueta', 'taller', 'damero'] },
  { k: 'calamar', costo: 2.6, grupo: 1, desde: 3, peso: 1.6, lugar: 'aire' }, { k: 'semaforo', costo: 2.8, grupo: 1, desde: 4, peso: 1.5, lugar: 'percha' }, { k: 'cerrojo', costo: 2.8, grupo: 1, desde: 5, peso: 1.6, lugar: 'suelo' }, { k: 'farsante', costo: 2.4, grupo: 2, desde: 6, peso: 1.9, lugar: 'suelo' },
  { k: 'anguila', costo: 2.2, grupo: 2, desde: 0, peso: 4.5, lugar: 'agua', regiones: ['temple'] }, { k: 'rondana', costo: 2.8, grupo: 1, desde: 0, peso: 3, lugar: 'riel', regiones: ['temple', 'filo'] },
];
/** Puestos con piso, donde sirve parar a cualquiera. */
export const firme = (p: Puesto): boolean => p.k === 'suelo' || p.k === 'percha';
export class Director {
  az: Azar; vistos = new Set<number>(); limpios = new Set<number>();
  encuentro: { tramo: number; cierre: boolean; ola: number; olas: number; creditos: number; t: number; quieto: number; evento: Evento | null; /** Segundos sin nadie en pie. */ calma: number } | null = null;
  constructor(semilla: number) { this.az = new Azar(semilla * 31 + 5); }
  creditos(g: Partida, i: number): number { const c = g.castillo.tramos[i], D = N.director; return (D.base + D.porTramo * c.paso + (D.porMinuto * g.t) / 60) * (c.id.startsWith('arena') ? D.arena : c.dato.cierre ? D.sala : /* una torre es larga: lleva el doble */ c.dato.boca ? 2 : 1) * (c.paso === 0 ? 0.5 : c.paso < 4 ? 0.8 : 1) * g.dif.creditos * (1 + N.duo.gente * Math.max(0, g.socios.length - 1)); }
  entrar(g: Partida, i: number): void {
    if (this.vistos.has(i)) return; this.vistos.add(i); g.golpesSala = 0; const c = g.castillo.tramos[i], cierre = c.dato.cierre; if (this.encuentro?.cierre) this.abrir(g, this.encuentro.tramo);
    if (!g.conEnemigos) { this.limpios.add(i); return; }
    const olas = c.dato.pisos ? 2 : c.id.startsWith('arena') ? 3 : cierre ? ACTOS : c.paso === 0 || c.id === 'cima' ? 1 : 2; this.encuentro = { tramo: i, cierre, ola: 0, olas, creditos: this.creditos(g, i) / (cierre && olas === ACTOS && !c.id.startsWith('arena') ? 1 : olas), t: N.director.oleada - 0.35, quieto: 0, calma: 0, evento: cierre ? this.sortear(g, i) : null };
    const ev = this.encuentro.evento, raro = toca(g, g.azRaro, i); g.rareza = ev; if (raro === 'ratero') soltarRatero(g, g.azRaro, i); else if (raro === 'gato') sembrar(g, i, 1, 'gato', g.azRaro); if (ev === 'duelo' || ev === 'capo') this.encuentro.olas = 1; if (c.id !== 'cima') sembrar(g, i, (ev === 'polvorin' ? 7 : cierre ? 3 : g.azCaldero.sig() < 0.6 ? 1 : 0) + (g.jugador.mods.mecha ? (cierre ? 6 : 2) : 0)); if (c.id !== 'cima') { if (cierre && c.paso > 1 && ev !== 'polvorin' && g.azCaldero.sig() < 0.65) sembrar(g, i, 1, 'gong'); sembrar(g, i, (cierre ? 3 : 5) + REGLA[g.mundoDe(i)].tinajas, 'tinaja'); encerrar(g, i, cierre); }
    if (cierre) { for (const p of g.lev.puertas) if (p.tramo === i && !p.atras) p.solido.on = true; g.ev('encierro', { tramo: i, olas: this.encuentro.olas }); if (ev) g.ev('evento', { k: ev }); }
  }
  private sortear(g: Partida, i: number): Evento | null { const c = g.castillo.tramos[i], E = N.evento, az = g.azCaldero, m = g.mundoDe(i); if (m !== 'alba' && !g.caidos.has(m) && !c.id.startsWith('arena') && c.paso >= E.desde && g.azPreso.sig() < N.preso.tirano) return 'capo'; /* mientras siga en pie, el tirano del reino puede bajar a cualquiera de sus salas */ if (c.id.startsWith('arena') || c.paso < E.desde || az.sig() > (g.jugador.mods.feria ? 0.95 : E.prob)) return null; if (g.jugador.mods.caceria && az.sig() < 0.55) return 'capo'; return az.de<Evento>([...EVENTOS]); }
  /** Dos élites distintas y nada más: la sala entera para ellas. */
  private duelo(g: Partida, i: number): void {
    const paso = g.castillo.tramos[i].paso * (g.infinito ? 1.8 : 1), l = this.az.baraja(g.lev.puestos[i].filter((p) => firme(p) && dist(p.p, g.jugador.pos) > 9)).sort((a, b) => (b.acto ?? 0) - (a.acto ?? 0)), ks = this.az.baraja((['guardian', 'tirador', 'mortero', 'zarza', 'plomada', 'muela'] as Clave[]).filter((k) => CARTAS.find((c) => c.k === k)!.desde <= Math.max(5, paso)));
    for (let n = 0; n < Math.min(2, l.length, ks.length); n++) g.nacer(ks[n], l[n].p, i, (1 + this.az.entero(3)) as Elite, g.vidaEnemigo * 1.25);
  }
  /** Un capo con su nombre y unos cuantos que le hacen de escolta. */
  private capo(g: Partida, i: number): void {
    const paso = g.castillo.tramos[i].paso * (g.infinito ? 1.8 : 1), l = this.az.baraja(g.lev.puestos[i].filter((p) => p.k === 'suelo' && dist(p.p, g.jugador.pos) > 10)).sort((a, b) => (a.acto ?? 0) - (b.acto ?? 0)); if (!l.length) return; const k = this.az.de((Object.keys(CAPOS) as Clave[]).filter((q) => CARTAS.find((c) => c.k === q)!.desde <= Math.max(3, paso))); g.nacer(k, l[0].p, i, 4);
    for (let n = 0; n < N.elite.escolta; n++) { const p = l[(n + 1) % l.length].p, a = n * 2.1; g.nacer('enjambre', { x: p.x + Math.cos(a) * 1.4, y: p.y + 0.05, z: p.z + Math.sin(a) * 1.4 }, i, 0, g.vidaEnemigo * N.evento.horda); }
  }
  private horda(g: Partida, i: number): void { const l = this.az.baraja(g.lev.puestos[i].filter((p) => p.k === 'suelo' && dist(p.p, g.jugador.pos) > 9)); if (!l.length) return; for (let n = 0; n < N.evento.hordaN; n++) { const p = l[n % l.length].p, a = n * 2.1; g.nacer('enjambre', { x: p.x + Math.cos(a) * 1.4, y: p.y + 0.05, z: p.z + Math.sin(a) * 1.4 }, i, 0, g.vidaEnemigo * N.evento.horda); } }
  private abrir(g: Partida, i: number): void { g.rareza = null; for (const p of g.lev.puertas) if (p.tramo === i && !p.atras) p.solido.on = false; }
  tick(g: Partida, dt: number): void {
    const q = this.encuentro; if (!q) return; q.t += dt; q.quieto += dt; const vivos = g.rivales.filter((e) => e.tramo === q.tramo).length;
    q.calma = vivos ? 0 : q.calma + dt; const ultimo = q.cierre && q.ola > 0 && q.ola === q.olas - 1; // antes del último acto la sala se queda sola un momento
    if (q.ola < q.olas && q.t > N.director.oleada && (ultimo ? q.calma > N.acto.silencio : vivos <= (q.ola ? (q.evento === 'horda' ? 3 : 1) : 99))) { q.ola++; q.t = 0; q.quieto = 0; this.montar(g, q.tramo, q.evento === 'duelo' || q.evento === 'capo' ? ACTOS : q.ola); if (q.ola === q.olas && g.castillo.tramos[q.tramo].id.startsWith('arena')) llamarJefe(g, q.tramo); else if (q.evento === 'duelo') this.duelo(g, q.tramo); else if (q.evento === 'capo') this.capo(g, q.tramo); else if (q.evento === 'horda') this.horda(g, q.tramo); else this.oleada(g, q.tramo, q.creditos * (q.cierre && !g.castillo.tramos[q.tramo].id.startsWith('arena') ? PARTE[q.ola - 1] : 1), q.cierre ? q.ola : 0, q.olas); g.entrando = null; if (q.ola > 1 && q.cierre) sembrar(g, q.tramo, q.evento === 'polvorin' ? 4 : 1); g.ev('oleada', { n: q.ola, de: q.olas }); return; }
    for (const p of g.lev.porTramo[q.tramo]) if (p.t === 'andamio' && p.k >= 1 && !p.lleno) { p.lleno = true; for (let n = 0; n < N.acto.tinajas; n++) { const a = n * 2.094 + 0.5; g.nacer('tinaja', { x: p.c.x + Math.sin(a) * 2.4, y: p.c.y + p.h.y + 0.03, z: p.c.z + Math.cos(a) * 2.4 }, q.tramo, 0, 1); } }
    if (q.t < 0.5) return;
    if (vivos === 0 && q.ola >= q.olas && !(g.torre?.tramo === q.tramo && !g.torre.fin)) { this.limpios.add(q.tramo); this.encuentro = null; if (q.cierre) { g.remate = N.acto.remate; g.ev('remate'); this.abrir(g, q.tramo); g.salas++; cobrarPlanchas(g, !!g.torre?.fin); if (!g.jugador.mods.sinSala) g.sumarReloj(N.reloj.sala); if (g.pres) cobrar(g); if (q.evento === 'duelo' || q.evento === 'capo') g.ofrecer('rama'); g.levantar(); g.ev('sala-limpia', { tramo: q.tramo, premio: g.castillo.tramos[q.tramo].id.startsWith('arena') ? 'region' : 'sala' }); } return; }
    if (q.cierre && q.quieto > N.director.atasco) { // nadie espera a un enemigo perdido: vuelve cerca del jugador, y la anguila que no sube queda varada en lo seco; la rondana que no llega se descarrila sola
      q.quieto = 0; for (const e of g.rivales) e.guarda = 0; const todos = g.lev.puestos[q.tramo].filter((p) => (p.acto ?? 0) <= q.ola && firme(p) || (p.k === 'aire' && (p.acto ?? 0) <= q.ola)), aire = todos.filter((p) => dist(p.p, g.jugador.pos) > 9), cerca = (aire.length ? aire : todos.slice()).sort((a, b) => dist(a.p, g.jugador.pos) - dist(b.p, g.jugador.pos));
      for (const [i, e] of g.rivales.filter((x) => x.tramo === q.tramo).entries()) if (e.k === 'rondana' && dist(e.pos, g.jugador.pos) > 14) g.golpear(e, 1e6, 'peligro', { x: 0, y: -1, z: 0 }); else if (e.k === 'anguila' && !e.enSuelo && (dist(e.pos, g.jugador.pos) > 14 || !g.mundo.libre(e.centro, g.jugador.centro))) { const p = cerca.find(firme); if (p) { e.pos = { ...p.p, y: p.p.y + 0.6 }; e.pasa('aturdido'); e.arriba = -9; g.ev('aparece', { p: e.pos }); } } else if (!e.jefe && e.k !== 'anguila' && e.k !== 'rondana' && (!(VOLADOR.has(e.k) && dist(e.pos, g.jugador.pos) < 45) && dist(e.pos, g.jugador.pos) > 14 || !g.mundo.libre(e.centro, g.jugador.centro))) { const p = cerca[Math.min(cerca.length - 1, i % 4)]; e.pos = { ...p.p, y: p.p.y + 0.1 }; e.vel = { x: 0, y: 0, z: 0 }; e.estado = 'nace'; e.t = 0; g.ev('aparece', { p: e.pos }); }
      if (g.rivales.some((e) => e.tramo === q.tramo && e.k === 'anguila' && !e.enSuelo && e.arriba > -9)) q.quieto = N.director.atasco - 3; // justo estaba atacando: se vuelve a mirar enseguida, no dentro de otra vuelta entera
    }
  }
  /** Los que esperan en las cornisas mientras se trepa de un piso al otro. */
  trepada(g: Partida, i: number): void { this.oleada(g, i, this.creditos(g, i) * N.asalto.horda * 0.5, 0, 1); }
  avisarMuerte(): void { if (this.encuentro) this.encuentro.quieto = 0; }
  /** Un grupo suelto de rebabas, para las fases de un jefe. */
  grupo(g: Partida, i: number, n: number): void { const l = this.az.baraja(g.lev.puestos[i].filter((p) => p.k === 'suelo' && dist(p.p, g.jugador.pos) > N.director.lejos)); for (let k = 0; k < Math.min(n, l.length); k++) g.nacer('enjambre', l[k].p, i, this.elite(g)); }
  private elite(g: Partida): Elite { const E = N.elite, p = g.paso - E.desde; return p < 0 || this.az.sig() > Math.min(E.max, E.prob + p * E.porPaso) ? 0 : ((1 + this.az.entero(3)) as Elite); }
  /** Olvida lo que pasó en tramos que ya no existen. */
  olvidar(fuera: ReadonlySet<number>): void { for (const i of fuera) { this.vistos.delete(i); this.limpios.delete(i); } if (this.encuentro && fuera.has(this.encuentro.tramo)) this.encuentro = null; }
  /** Prepara la escena de un acto: bajan los andamios que tocan y todos entran desde arriba, uno detrás de otro. */
  private montar(g: Partida, i: number, acto: number): void {
    const c = g.castillo.tramos[i]; if (!c.dato.cierre) return; const ps = abrirActo(g.lev.porTramo[i], acto), techo = c.vols[0].max.y - 2; g.ev('acto', { n: acto, ps });
    g.entrando = { t: ps.length ? N.acto.sube : 0, alto: (p) => { const h = g.mundo.rayo({ x: p.x, y: p.y + 2.6, z: p.z }, { x: 0, y: 1, z: 0 }, 40); return Math.max(0, Math.min(16, (h && !h.s.movil ? h.p.y : techo) - p.y - 2.6)); } };
  }
  private oleada(g: Partida, i: number, creditos: number, acto = 0, actos = 1): void {
    const mundo = g.mundoDe(i), cria = REGLA[mundo].cria, region = g.castillo.tramos[i].region, paso = g.castillo.tramos[i].paso * (g.infinito ? 1.8 : 1), puestos = g.lev.puestos[i].filter((p) => (p.acto ?? 0) <= acto), ys = puestos.filter(firme).map((p) => p.p.y).sort((a, b) => a - b), meta = ys[Math.round((ys.length - 1) * (acto ? (acto - 1) / Math.max(1, actos - 1) : 0))] ?? 0, usados = new Set<V3>(); let c = creditos, grupos = 0;
    const lugar = (k: Carta['lugar'], arriba = false): V3 | null => { let l = this.az.baraja(puestos.filter((p) => (arriba ? p.acto === acto && (k === 'aire') === (p.k === 'aire') : p.k === k || (k === 'suelo' && !!p.acto && p.k === 'percha')) && !usados.has(p.p) && dist(p.p, g.jugador.pos) > N.director.lejos)); if (!l.length) l = puestos.filter((p) => !usados.has(p.p) && dist(p.p, g.jugador.pos) > N.director.lejos && (k === 'suelo' || k === 'percha' ? firme(p) : p.k === k)); const j = g.jugador, p = acto ? l.map((q) => ({ q, n: lucir(q.p, j.pos, j.yaw, meta) + this.az.sig() * 7 })).sort((a, b) => a.n - b.n)[0]?.q : l.sort((a, b) => Math.abs(dist(a.p, g.jugador.pos) - 20) - Math.abs(dist(b.p, g.jugador.pos) - 20) + (this.az.sig() - 0.5) * 16)[0]; if (!p) return null; usados.add(p.p); return p.p; };
    while (c > 1 && grupos < 7 && g.rivales.length < N.director.vivos) {
      const ops = CARTAS.filter((k) => k.desde <= paso && k.costo <= c && (!k.regiones || k.regiones.includes(region)) && (!k.mundos || k.mundos.includes(mundo)) && puestos.some((p) => p.k === k.lugar)).map((k) => (cria[k.k] ? { ...k, peso: k.peso * cria[k.k]! } : k)); if (!ops.length) break; let r = this.az.sig() * ops.reduce((a, o) => a + o.peso, 0); let carta = ops.find((o) => (r -= o.peso) <= 0) ?? ops[0]; const pieza = acto > 1 && acto === actos && !grupos ? ops.filter((o) => PIEZA.includes(o.k)).sort((a, b) => b.costo - a.costo)[this.az.sig() < 0.65 ? 0 : 1] : undefined; if (pieza) carta = pieza; grupos++;
      const p0 = (pieza && lugar(carta.lugar, true)) || lugar(carta.lugar); if (!p0) { c -= 1; continue; }
      const n = Math.min(carta.grupo, Math.floor(c / carta.costo), N.director.vivos - g.rivales.length); for (let k = 0; k < n; k++) { const p = carta.k === 'enjambre' ? { x: p0.x + Math.cos(k * 2.1) * (k ? 1.3 : 0), y: p0.y + 0.05, z: p0.z + Math.sin(k * 2.1) * (k ? 1.3 : 0) } : (k ? lugar(carta.lugar) : p0); if (!p) break; const el = k === 0 && pieza && paso >= N.elite.desde && c > carta.costo * 1.8 ? ((1 + this.az.entero(3)) as Elite) : k === 0 && c > carta.costo * 1.8 ? this.elite(g) : 0; c -= carta.costo * (el ? 1.8 : 1); const e = g.nacer(carta.k, p, i, el); if (puestos.some((q) => q.acto && q.k === 'percha' && dist(q.p, p) < 2.5)) e.guarda = N.acto.guarda; }
    }
  }
}
