// Lo que viaja entre quienes suben juntos: fotos frecuentes del anfitrión y avisos sueltos que no se pueden perder.
// Nada de lo que llega se usa sin medirlo: del otro lado puede haber cualquier cosa.
import { copia, mas, resta, v3, type V3, dist } from './vec.ts';
import { Enemigo, TALLA, type Clave, type Elite, type Bola, type Onda } from './enemigos.ts';
import { despedir } from './patada.ts';
import { reservar } from './cine.ts';
import { NEUTRO } from './objetos.ts';
import { N } from './numeros.ts';
import { EVENTOS, type Evento } from './raros.ts';
import { abrirActo } from './actos.ts';
import { seguirTorre } from './asalto.ts';
import { cobrarPlanchas } from './grabados.ts';
import type { ZonaNueva } from './zonas.ts';
import { EST, HERIDO, type Pose, type Aviso, type Tiro } from './pareja.ts';
import { Artillera, Pendulo } from './clases.ts';
import { Hilandera, tenderAjeno } from './hilandera.ts';
import { Veladora } from './veladora.ts';
import { REGLA, type LienzoId } from './lienzos.ts';
import { MALES } from './males.ts';
import type { Partida } from './partida.ts';

type N3 = [number, number, number];
/** Un enemigo en una foto: id, clave, posición, giro, vida, vida máxima, estado, tiempo en él, aviso, mira arriba, élite, abierto, quiebre, señas. */
type Ficha = [number, string, number, number, number, number, number, number, string, number, number, number, number, number, number, number];
export interface Foto { q: 'foto'; n: number; /** De qué sala o subida es: lo de una anterior no vale. */ s?: number; /** Reloj quieto por algo que le pasó al jefe. */ calma: number; marea: number; paso: number; yo: Pose; es: Ficha[]; jefe: [number, number, number] | null; /** En qué piso va la pelea y si se está trepando (0 o 1): la torre o la cima. Va en cada foto para que un corte no lo pierda. */ piso?: [number, number] | null }
export type Suelto =
  | { q: 'zona'; z: ZonaNueva } | { q: 'onda'; o: Onda } | { q: 'bola'; b: Pick<Bola, 'pos' | 'vel' | 'dano' | 'filo' | 'r' | 'sigue' | 'gira' | 'mal' | 'falsa'> }
  | { q: 'puertas'; on: number[] } | { q: 'acto'; tramo: number; n: number } | { q: 'muere'; id: number; tipo: string; dir: V3; v: number; k: string; p: V3; yaw: number; elite: number; jefe: boolean }
  | { q: 'aviso'; a: Aviso } | { q: 'golpe'; id: number; d: number; tipo: string; dir: V3 } | { q: 'empuja'; id: number; v: V3; lanza: boolean } | { q: 'paga'; s: number; de: string } | { q: 'ven'; tramo: number } | { q: 'suceso'; t: string; d: unknown } | { q: 'fin'; f: string }
  | { q: 'hace'; t: string; d: unknown } | { q: 'senal'; p: V3; k: string } | { q: 'saludo' } | { q: 'carta'; id: string } | { q: 'empujon'; v: V3 } | { q: 'hilo'; a: V3; b: V3 } | { q: 'mote'; id: string } | { q: 'reserva'; ids: number[] } | { q: 'cuentas'; de: [number, number][]; duos: number };

const r2 = (x: number): number => Math.round(x * 100) / 100, num = (x: unknown, a: number, b: number): number => { if (typeof x !== 'number' || !(x >= a && x <= b)) throw new Error('fuera de rango'); return x; };
/** Sucesos del anfitrión que el invitado también ve y oye. */
export const ECOS: ReadonlySet<string> = new Set(['encierro', 'evento', 'oleada', 'sala-limpia', 'remate', 'region', 'jefe', 'fase', 'jefe-huye', 'jefe-asoma', 'piso', 'sube-final', 'cebo', 'amague', 'jefe-muere', 'dia', 'dia-cae', 'sacude', 'campana', 'misa', 'misa-fin', 'nana', 'coro', 'mortero', 'explosion', 'rinde', 'quiebre', 'chilla', 'duo', 'ratero', 'gato', 'jaula', 'libera', 'alza', 'derroca', 'propina', 'anicos', 'caldero', 'gong', 'parpadea', 'embiste-alfil', 'desarma', 'arma', 'desvelo']);
/** Gestos de cada quien que el otro tiene que ver: con qué pega, cómo se mueve, qué le salió. */
export const GESTOS: ReadonlySet<string> = new Set('ulti ulti-golpe bolido corte tajo tajo-paso embiste cruza-fin patea suelta-pie patada voladora pisoton parry desvia contra escopeta fuelle cohete salva pegote explosion revienta disco caza rebote clava aguja aguja-clava honda jala hebra-choca cierre cierre-fin polilla polilla-muerde vela vela-fin circulo circulo-quema trueque misa misa-fin estampa bolos ejecuta critico salto-aire salto-pared impulso bota trepa riel surca salpica aterriza presta presta-fin presta-giro presta-frasco presta-carga rescoldo reaviva'.split(' '));
/** Copia de un dato ajeno con solo números, letras simples y listas cortas: nada que pueda volverse código en pantalla. */
export const limpio = (x: unknown, h = 0): unknown => { if (typeof x === 'number' && Number.isFinite(x) || typeof x === 'boolean' || x === null || x === undefined) return x; if (typeof x === 'string') return x.replace(/[^\p{L}\p{N} _.-]/gu, '').slice(0, 40); if (h > 3 || typeof x !== 'object') return null; if (Array.isArray(x)) return x.slice(0, 40).map((y) => limpio(y, h + 1)); return Object.fromEntries(Object.entries(x).slice(0, 20).filter(([k]) => /^[a-z]{1,12}$/i.test(k)).map(([k, y]) => [k, limpio(y, h + 1)])); };
const LEJOS = 1e5, TOPE = 80; export const punto3 = (p: unknown, m = LEJOS): V3 => { const q = p as V3; return v3(num(q?.x, -m, m), num(q?.y, -m, m), num(q?.z, -m, m)); }; export const texto = (s: unknown): string => { if (typeof s !== 'string' || !/^[\w-]{1,24}$/.test(s)) throw new Error('texto raro'); return s; };
/** Lo que cada oficio tiene en el aire, para que el otro lo vea pasar. */
function volando(g: Partida): Tiro[] {
  const c = g.clase, f = (k: number, id: number, p: V3, v: V3 = v3()): Tiro => [k, Math.abs(id) % 1e6, r2(p.x), r2(p.y), r2(p.z), r2(v.x), r2(v.y), r2(v.z)];
  return (c instanceof Artillera ? c.cohetes.map((q) => f(q.pega ? 1 : 0, q.id, q.pos, q.quieto ? v3() : q.vel)) : c instanceof Pendulo ? (c.disco.modo === 'mano' ? [] : [f(2, 1, c.disco.pos, c.disco.modo === 'quieto' ? v3() : c.disco.vel)]) : c instanceof Hilandera ? c.agujas.map((q) => f(3, q.id, q.pos, q.vel)) : c instanceof Veladora ? [...c.velas.map((q) => f(5, q.id, q.p)), ...c.polillas.map((q) => f(4, q.id, q.pos, q.vel))] : []).slice(0, 16);
}
/** Qué está haciendo quien juega de este lado, en un número. */
export const haciendo = (g: Partida): number => { const j = g.jugador, p = g.patada; return (g.caido ? EST.caido : j.riel ? EST.riel : j.barra ? EST.barra : j.trepa ? EST.trepa : p.vuela ? EST.voladora : j.pisoton ? EST.pisoton : j.pared ? (j.pared.lado > 0 ? EST.pared : EST.pared2) : p.carga > 0 ? EST.carga : 0) | (g.herida > N.vida.sangra - 0.3 ? HERIDO : 0); };
export const posar = (g: Partida): Pose => { const j = g.jugador; return { p: v3(r2(j.pos.x), r2(j.pos.y), r2(j.pos.z)), v: v3(r2(j.vel.x), r2(j.vel.y), r2(j.vel.z)), yaw: r2(j.yaw), pitch: r2(j.pitch), suelo: j.enSuelo, slide: j.slide, e: haciendo(g), ts: volando(g), r: r2(Math.max(0, g.reloj)) }; };
export function leerPose(m: unknown): Pose | null { try { const q = m as Pose; return { p: punto3(q.p), v: punto3(q.v, 400), yaw: num(q.yaw, -1e4, 1e4), pitch: num(q.pitch, -4, 4), suelo: q.suelo === true, slide: q.slide === true, e: Number.isInteger(q.e) && q.e! >= 0 && q.e! < 32 ? q.e : 0, ts: Array.isArray(q.ts) ? q.ts.slice(0, 16).filter((t) => Array.isArray(t) && t.length === 8).map((t) => t.map((x, i) => (i ? num(x, -LEJOS * 10, LEJOS * 10) : num(x, 0, 5))) as Tiro) : [], r: q.r === undefined ? 0 : num(q.r, 0, 1e5) }; } catch { return null; } }

export function fotografiar(g: Partida, n: number): Foto {
  return { q: 'foto', n, calma: r2(g.calma), marea: r2(g.marea), paso: g.paso, yo: posar(g), jefe: g.jefe && [g.jefe.en.id, g.jefe.fase, r2(g.jefe.muda)], piso: g.torre ? [g.torre.piso, g.torre.sube ? 1 : 0] : g.final ? [g.final.piso, 0] : null, es: g.enemigos.slice(0, TOPE).map((e): Ficha => [e.id, e.k, r2(e.pos.x), r2(e.pos.y), r2(e.pos.z), r2(e.yaw), r2(e.vida), r2(e.vidaMax), e.estado, r2(e.t), r2(e.aviso), r2(e.arriba), e.elite, r2(e.abierto), r2(e.quiebre), (e.jefe ? 1 : 0) | (e.neutro ? 2 : 0) | (e.rojo ? 4 : 0) | (e.enSuelo ? 8 : 0) | (e.asoma ? 16 : 0) | (e.marca << 5)]) };
}
/** Del lado del invitado: guarda la última foto y desliza a cada enemigo hacia ella. */
export class Replica {
  private ultima = -1; private metas = new Map<number, V3>(); private claves: ReadonlySet<string>;
  constructor(claves: Iterable<string>) { this.claves = new Set(claves); }
  /** Pone la foto en la partida. Falso si vino vieja o rota, y entonces no cambia nada. */
  revelar(g: Partida, m: unknown): boolean {
    let f: Foto, es: Ficha[], yo: Pose | null; try {
      f = m as Foto; if (num(f.n, 0, 1e9) <= this.ultima || !Array.isArray(f.es) || f.es.length > TOPE) return false; yo = leerPose(f.yo); if (!yo) return false; num(f.calma, 0, 1e3); num(f.marea, 0, 1);
      es = f.es.map((e) => { if (!Array.isArray(e) || e.length !== 16 || !this.claves.has(e[1])) throw new Error('enemigo raro'); e.forEach((x, i) => { if (i === 8) texto(x); else if (i !== 1) num(x, -1e7, 1e9); }); return e; });
    } catch { return false; }
    const jf = f.jefe; if (jf !== null && (!Array.isArray(jf) || jf.length !== 3 || jf.some((x) => typeof x !== 'number' || !Number.isFinite(x)))) return false; const pi = f.piso ?? null; if (pi !== null && (!Array.isArray(pi) || pi.length !== 2 || pi.some((x) => !Number.isInteger(x) || x < 0 || x > 2))) return false; this.ultima = f.n; if (pi) this.alzar(g, pi[0], pi[1] === 1); g.calma = f.calma; g.marea = f.marea; g.socios.find((x) => x.id === 0)?.poner(yo); const hay = new Map(g.enemigos.map((e) => [e.id, e])), nuevos: Enemigo[] = [];
    for (const [id, k, x, y, z, yaw, vida, max, estado, t, aviso, arriba, elite, abierto, quiebre, s] of es) {
      let e = hay.get(id); const p = v3(x, y, z); if (!e || e.k !== k) { e = new Enemigo(id, k as Clave, p, g.tramo, max, elite as Elite); g.ev('aparece', { p }); }
      e.vidaMax = max; e.vida = vida; e.yaw = yaw; e.estado = estado as Enemigo['estado']; e.t = t; e.aviso = aviso; e.arriba = arriba; e.abierto = abierto; e.quiebre = quiebre; e.jefe = !!(s & 1); e.neutro = !!(s & 2); e.rojo = !!(s & 4); e.enSuelo = !!(s & 8); e.asoma = !!(s & 16); e.marca = s >> 5; this.metas.set(id, p); nuevos.push(e);
    }
    const en = jf && nuevos.find((e) => e.id === jf[0]); g.jefe = en ? { ...(g.jefe?.en === en ? g.jefe : { en, tramo: g.tramo, ataque: '', t: 0, dura: 1, previo: [], agenda: [], tajadas: 99, n: 0, pausa: false, acoso: 0 }), fase: Math.max(0, Math.min(2, Math.round(jf[1]))), muda: jf[2] } : null;
    g.enemigos = nuevos; for (const id of this.metas.keys()) if (!nuevos.some((e) => e.id === id)) this.metas.delete(id); return true;
  }
  /** El piso de la foto manda: si un aviso se perdió, acá se pone al día. */
  private alzar(g: Partida, piso: number, sube: boolean): void { const T = g.torre; if (T) { if (T.piso !== piso || T.sube !== sube) seguirTorre(g, piso, sube); } else if (piso && g.castillo.tramos[g.tramo].id === 'cima' && g.lev.porTramo[g.tramo].some((p) => p.t === 'viento' && p.quieto && p.acto! <= piso)) g.ev('acto', { n: piso, ps: abrirActo(g.lev.porTramo[g.tramo], piso) }); }
  mover(g: Partida, dt: number): void { const k = 1 - Math.exp(-dt * 18); for (const e of g.enemigos) { const m = this.metas.get(e.id); if (!m) continue; const d = resta(m, e.pos); e.t += dt; e.golpeado += dt; e.pos = Math.hypot(d.x, d.y, d.z) > 6 ? copia(m) : mas(e.pos, d, k); } }
}
/** Aplica un aviso suelto. `anfitrion` dice de qué lado estamos: cada lado acepta solo lo que le toca oír. */
export function acatar(g: Partida, m: unknown, anfitrion: boolean, de = anfitrion ? 1 : 0): boolean {
  try {
    const s = m as Suelto; switch (s.q) { // esto vale para los dos lados
      case 'empujon': { const j = g.jugador, v = punto3(s.v, 60); if (g.fin || g.rescate || g.caido) return true; j.lanzar(v); j.recargarAire(); j.gracia = Math.max(j.gracia, 0.45); g.ev('salto-aire', { p: copia(j.pos) }); return true; }
      case 'hilo': tenderAjeno(g, punto3(s.a), punto3(s.b)); return true;
    }
    if (anfitrion) switch (s.q) {
      case 'golpe': { const e = g.enemigos.find((x) => x.id === s.id); if (e) g.golpeAjeno(e, num(s.d, 0, 5000), texto(s.tipo), punto3(s.dir, 2), de); return true; }
      case 'empuja': { const e = g.enemigos.find((x) => x.id === s.id), v = punto3(s.v, 90); if (!e || e.jefe || e.vida <= 0 || e.estado === 'nace' || e.marca) return true; if (s.lanza === true) despedir(e, v); else { if (!e.neutro) e.aturdir(); e.vel = v; } return true; }
      case 'reserva': { if (!Array.isArray(s.ids) || s.ids.length > 14) return false; reservar(g, s.ids.map((i) => num(i, 0, 1e9)), de + 1); return true; }
      default: return false;
    }
    switch (s.q) {
      case 'zona': { const z = s.z; g.zona({ ...z, c: punto3(z.c), r: num(z.r, 0, 200), alto: num(z.alto, -50, 200), aviso: num(z.aviso, 0, 30), dura: num(z.dura, 0, 60), dano: num(z.dano, 0, 500), causa: texto(z.causa), corte: z.corte && { a: num(z.corte.a, -100, 100), de: num(z.corte.de, -200, 200), a2: num(z.corte.a2, -200, 200) }, tira: z.tira === undefined ? undefined : num(z.tira, -60, 60) }); return true; }
      case 'onda': g.ondas.push({ c: punto3(s.o.c), r: num(s.o.r, 0, 200), dio: false, dano: s.o.dano === undefined ? undefined : num(s.o.dano, 0, 500), hasta: s.o.hasta === undefined ? undefined : num(s.o.hasta, 0, 300) }); g.ev('onda', { p: punto3(s.o.c) }); return true;
      case 'bola': g.disparar({ pos: punto3(s.b.pos), vel: punto3(s.b.vel, 400), de: 'enemigo', dano: num(s.b.dano, 0, 500), filo: s.b.filo === true || undefined, r: s.b.r === undefined ? undefined : num(s.b.r, 0.3, 4), sigue: s.b.sigue === undefined ? undefined : num(s.b.sigue, 0, 4), gira: s.b.gira === undefined ? undefined : num(s.b.gira, -4, 4), falsa: s.b.falsa === true || undefined, mal: s.b.mal !== undefined && Object.hasOwn(MALES, texto(s.b.mal)) ? s.b.mal : undefined }); return true;
      case 'puertas': { const on = new Set(s.on.slice(0, 200).map((i) => num(i, 0, 1e5))); g.lev.puertas.forEach((p, i) => { if (!p.atras) p.solido.on = on.has(i); }); const c = g.lev.puertas.find((p, i) => !p.atras && on.has(i)); g.director.encuentro = c ? { tramo: c.tramo, cierre: true, ola: 1, olas: 1, creditos: 0, t: 0, quieto: 0, evento: null, calma: 0 } : null; return true; }
      case 'acto': { const ps = g.lev.porTramo[num(s.tramo, 0, 1e5)]; if (!ps) return false; g.ev('acto', { n: s.n, ps: abrirActo(ps, num(s.n, 0, 9)) }); return true; }
      case 'muere': { // la foto ya pudo haberlo borrado: el aviso trae todo lo que hace falta
        const k = texto(s.k) as Clave, tipo = texto(s.tipo), dir = punto3(s.dir, 2), p = punto3(s.p), jefe = s.jefe === true; if (!Object.hasOwn(TALLA, k)) return false; g.enemigos = g.enemigos.filter((x) => x.id !== s.id); g.ev('muerte', { p, id: num(s.id, 0, 1e9), k, tipo, dir, yaw: num(s.yaw, -1e4, 1e4), elite: num(s.elite, 0, 4) as Elite });
        if (NEUTRO.has(k)) return true; g.bajas++; g.jugador.recargarAire(); g.estilo.sumar(g, tipo, num(s.v, 0, 5000)); { const M = g.jugador.mods, el = num(s.elite, 0, 4); g.sumarReloj(N.reloj.muerte + N.reloj.porRango * g.estilo.rango + (el ? N.elite.tiempo * (1 + 0.5 * M.ladron) : 0)); g.curar(N.vida.baja + M.curaBaja); } if (jefe && k !== 'dia') { g.jefes++; g.ofrecer('jefe'); } return true; }
      case 'paga': g.sumarReloj(num(s.s, 0, 120), s.de ? texto(s.de) : ''); return true;
      case 'ven': g.traerA(num(s.tramo, 0, 1e5)); return true; case 'fin': g.cerrarAjeno(s.f === 'gano' || s.f === 'murio' ? s.f : 'tiempo'); return true;
      case 'suceso': { if (!ECOS.has(s.t)) return false; if (s.t === 'evento') { const k = (s.d as { k?: Evento })?.k; g.rareza = k && EVENTOS.includes(k) ? k : null; } else if (s.t === 'sala-limpia') { g.rareza = null; cobrarPlanchas(g, (s.d as { premio?: string }).premio === 'region'); g.levantar(); } else if (s.t === 'jefe') { if (!g.caido) g.reloj = Math.max(g.reloj, g.luzDeArena); } else if (s.t === 'anicos' && (s.d as { mundo?: string }).mundo === 'cuento') { const j = g.jugador; if (dist(j.centro, punto3((s.d as { p: V3 }).p)) < 5) { j.lanzar(v3(j.vel.x, Math.max(j.vel.y, 15), j.vel.z)); j.recargarAire(); } } else if (s.t === 'libera' || s.t === 'derroca') { const m = (s.d as { mundo?: LienzoId }).mundo; if (m && Object.hasOwn(REGLA, m)) { if (s.t === 'libera') g.gente[m] = (g.gente[m] ?? 0) + 1; else g.caidos.add(m); } } else if (s.t === 'piso') seguirTorre(g, num((s.d as { n?: unknown }).n, 0, 2), false); else if (s.t === 'jefe-huye') { seguirTorre(g, num((s.d as { etapa?: unknown }).etapa, 1, 3) - 1, true); g.levantar(); cobrarPlanchas(g, true); /* cada quien cobra por los golpes que le entraron */ g.estilo.carga = Math.max(g.estilo.carga, 0.3); } else if (s.t === 'alza') { g.alzadas++; g.presta.carga = Math.min(g.presta.tope, g.presta.carga + 1); } g.ev(s.t as 'fase', { ...(limpio(s.d) as object), eco: true } as never); return true; }
      case 'aviso': { const a = s.a; g.herir(num(a.d, 0, 500), a.desde && punto3(a.desde), texto(a.causa), a.aunque === true); return true; }
      default: return false;
    }
  } catch { return false; }
}
