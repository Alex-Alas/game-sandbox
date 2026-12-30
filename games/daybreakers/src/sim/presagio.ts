// PRESAGIO: quien no duerme sueña la sala antes de cruzarla. Un solo golpe lo despierta en la puerta y todo vuelve a su lugar, menos el tiempo que gastó.
// Lo que gana en estilo se junta aparte y recién al terminar la sala se vuelve tiempo. La sala es siempre la misma: se aprende.
// Con un jefe es distinto: lo que se le arranca (tajadas, fases, pedazos de sol y parries) se cobra en el momento.
import { Azar } from './azar.ts';
import { rearmarTorre } from './asalto.ts';
import { rearmarFinal } from './hardline.ts';
import { nuevaClase } from './clases.ts';
import { arriesga } from './instinto.ts';
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';
import { copia, v3, type V3 } from './vec.ts';

interface Guardado { aguante: number; xp: number; nivel: number; bajas: number; parrys: number; puntos: number; total: number; carga: number; discos: Set<number> }
export interface Presagio {
  tramo: number; ini: { p: V3; yaw: number }; /** Estilo juntado en este intento. */ junta: number; /** Ya se terminó: solo queda salir. */ hecha: boolean; /** Mejoras ganadas antes de entrar, que todavía se pueden elegir. */ libres: number;
  /** Veces que despertó en esta sala y en toda la partida. */ veces: number; total: number; /** Fase del jefe ya alcanzada, o -1 si no apareció. */ jefe: number; /** Por dónde vino, para volver por el mismo camino. */ pista: V3[]; tPista: number; guarda: Guardado; paga: boolean; /** La tajada más baja del jefe que ya se cobró: despertar no la vuelve a pagar. */ tajada: number;
}
const guardar = (g: Partida): Guardado => { const j = g.jugador, e = g.estilo; return { aguante: Math.max(1, j.aguante), xp: g.xp, nivel: g.nivel, bajas: g.bajas, parrys: g.parrys, puntos: e.puntos, total: e.total, carga: e.carga, discos: new Set(g.lev.discos.filter((d) => d.tomado).map((d) => d.id)) }; };
/** Cuánto tiempo vale lo juntado: siempre algo, y cada punto rinde menos que el anterior. */
export const vale = (g: Partida, q: Presagio): number => { const P = N.presagio, c = g.castillo.tramos[q.tramo]; return (c?.dato.cierre ? P.sala : P.paso) + P.max * (1 - Math.exp(-q.junta / P.escala)); };
const sembrarAzar = (g: Partida, i: number): void => { g.director.az = new Azar(g.semilla * 31 + 5 + i * 977); g.azCaldero = new Azar(g.semilla * 71 + 29 + i * 613); };

/** Se llama al pisar un tramo nuevo, antes de que el director lo pueble. */
export function entrarSala(g: Partida, i: number, ini: { p: V3; yaw: number }): void {
  const a = g.pres, r = g.lev.rutas[i]?.slice().sort((x, y) => Math.hypot(x[0].p.x - ini.p.x, x[0].p.z - ini.p.z) - Math.hypot(y[0].p.x - ini.p.x, y[0].p.z - ini.p.z))[0] ?? []; if (a && !a.hecha) cobrar(g);
  let p = copia(ini.p), yaw = ini.yaw; if (arriesga(g, i, p, 0.6)) for (let k = 0; k < Math.min(4, r.length - 1); k++) if (!arriesga(g, i, r[k].p, 0.6) && g.mundo.rayo(v3(r[k].p.x, r[k].p.y + 1, r[k].p.z), v3(0, -1, 0), 2)) { p = copia(r[k].p); yaw = Math.atan2(r[k + 1].p.x - p.x, r[k + 1].p.z - p.z); break; } // nunca se despierta adentro de algo que mata
  g.pres = { tramo: i, ini: { p, yaw }, junta: 0, hecha: false, libres: g.pendientes, veces: 0, total: a?.total ?? 0, jefe: -1, pista: [], tPista: 0, guarda: guardar(g), paga: false, tajada: N.jefe.tajadas }; sembrarAzar(g, i);
  g.reloj = Math.max(g.reloj, N.presagio.minimo); g.jugador.gracia = Math.max(g.jugador.gracia, N.presagio.gracia); g.ev('presagio-entra', { i });
}
/** Terminó la sala: lo juntado se vuelve tiempo. */
export function cobrar(g: Partida): void {
  const q = g.pres; if (!q || q.hecha) return; const s = vale(g, q); q.hecha = true; q.paga = true; g.sumarReloj(s); q.paga = false; g.ev('presagio-cobra', { s, veces: q.veces }); q.junta = 0;
}
/** Lo tocaron. Desanda el camino y todo empieza de nuevo. */
export function despertar(g: Partida, causa: string): void {
  const q = g.pres!, j = g.jugador; if (g.rescate || g.fin) return; q.veces++; q.total++; g.causa = causa; const pista = [copia(j.pos), ...q.pista.slice().reverse(), copia(q.ini.p)];
  g.rescate = { t: 0, dura: N.presagio.rebobina, a: copia(j.pos), b: copia(q.ini.p), pista }; j.lanzar(v3()); j.gracia = 1; g.bolas = []; g.ondas = []; g.zonas = []; g.ev('despierta', { p: copia(j.pos), causa, veces: q.veces });
}
/** Un paso del sueño: deja migas del camino. */
export function sonar(g: Partida, dt: number): void { const q = g.pres!; if (g.jefe) q.jefe = Math.max(q.jefe, g.jefe.fase); q.tPista -= dt; if (q.tPista > 0) return; q.tPista = 0.08; q.pista.push(copia(g.jugador.pos)); if (q.pista.length > 500) q.pista = q.pista.filter((_, i) => i % 2); }
/** Ya está de vuelta en la puerta: la sala se rearma igual. */
export function rearmar(g: Partida): void {
  const q = g.pres!, j = g.jugador, s = q.guarda, i = q.tramo, D = g.director; q.pista = []; q.tPista = 0; j.yaw = q.ini.yaw; j.gracia = N.presagio.gracia; j.riel = null; j.barra = null; j.aguante = s.aguante; g.heridas = g.herida = 0; g.mania.patada = g.mania.corte = 0; g.remate = g.congelado = 0; g.escala = 1; g.dorada = 0; g.tejido = []; g.pasarA(i, { p: copia(q.ini.p), yaw: q.ini.yaw });
  g.clase = nuevaClase(g.clase.id, g.arma); if (q.hecha) { g.ev('presagio', { yaw: q.ini.yaw }); return; } // lo ya limpio queda limpio
  q.junta = 0; g.xp = s.xp; g.nivel = s.nivel; g.bajas = s.bajas; g.parrys = s.parrys; g.estilo.puntos = s.puntos; g.estilo.total = s.total; g.estilo.carga = s.carga; g.recortar(q.libres);
  g.enemigos = g.enemigos.filter((e) => e.tramo !== i); g.jefe = null; g.mareaFija = null; g.mareaRitmo = g.mareaBase; if (g.final) rearmarFinal(g);
  for (const d of g.lev.discos) if (!d.sol && !s.discos.has(d.id)) d.tomado = false; for (const p of g.lev.puertas) if (p.tramo === i && !p.atras) p.solido.on = false;
  for (const p of g.lev.porTramo[i]) { if (p.t === 'andamio') { p.on = false; p.k = 0; p.lleno = false; } else if (p.t === 'fragil') { p.pisada = p.rota = 0; p.solido!.on = true; } }
  D.olvidar(new Set([i])); D.encuentro = null; sembrarAzar(g, i); D.entrar(g, i); const e = g.director.encuentro; if (q.jefe >= 0 && e) { e.ola = e.olas - 1; e.t = 99; e.calma = 99; }
  rearmarTorre(g); if (q.jefe >= 0) g.calma = N.jefe.luz.calma / 2; g.cerca(); g.ev('presagio', { yaw: q.ini.yaw });
}
