// El cuerpo común de los enemigos y los cuatro primeros. Todos usan la altura: el enjambre salta a donde estés, el tirador
// cambia de percha, el guardián se lanza como un yunque y el vigía busca ponerse encima. Los demás piensan en mentes.ts y jefes.ts.
import { conjurar } from './disparos.ts';
import { despenetrar, mover, type Contacto, type Solido } from './colision.ts';
import type { Mal } from './males.ts';
import { MENTES } from './mentes.ts';
import { N } from './numeros.ts';
import { arriesga, instinto } from './instinto.ts';
import { alBorde, bajar, brincar, suelo } from './pisada.ts';
import type { Partida } from './partida.ts';
import { aguardar, rodar } from './patada.ts';
import { aSegmento } from './peligros.ts';
import type { Riel } from './rieles.ts';
import { dormir, huir } from './raros.ts';
import { copia, difAng, dist, distH, largo, largoH, lim, mas, mezcla, por, punto, resta, suma, unidad, unidadH, v3, type V3 } from './vec.ts';

export type Clave = 'enjambre' | 'tirador' | 'guardian' | 'vigia' | 'plomada' | 'zarza' | 'arpia' | 'mortero' | 'anguila' | 'rondana' | 'muela' | 'devana' | 'guiverno' | 'desvelado' | 'coro' | 'nodriza' | Foraneo | 'caldero' | 'tinaja' | 'gong' | 'ratero' | 'gato' | 'preso' | Jefazo | 'nucleo' | 'dia';
/** Los que dibuja un solo reino, o unos pocos: ver foraneos.ts. */
export type Foraneo = 'alfil' | 'tintero' | 'gota' | 'estatica' | 'sahumador' | 'rezagado' | 'seta' | 'armazon' | Bromista;
/** Los que estorban más de lo que pegan: ver bromistas.ts. */
export type Bromista = 'calamar' | 'semaforo' | 'cerrojo' | 'farsante';
export type Jefazo = 'fraguador' | 'veleta' | 'campana' | 'astro' | 'tipografa' | 'aerostato' | 'ancla' | 'juez';
export const VOLADOR = new Set<Clave>(['vigia', 'plomada', 'arpia', 'anguila', 'rondana', 'devana', 'guiverno', 'estatica', 'rezagado', 'calamar', 'veleta', 'campana', 'astro', 'aerostato', 'ancla', 'juez', 'nucleo', 'dia']);
/** Marca de élite: 1 ígneo (deja fuego), 2 veloz, 3 acorazado. */
/** 4 es un capo: uno solo, enorme y con nombre. */
export type Elite = 0 | 1 | 2 | 3 | 4;
export type Estado = 'nace' | 'sigue' | 'prepara' | 'golpe' | 'recupera' | 'salta' | 'aturdido';
export interface Bola { id: number; pos: V3; vel: V3; de: 'enemigo' | 'jugador'; dano: number; t: number; /** Hoja: atraviesa y no se devuelve. */ filo?: boolean; /** Tamaño; 1 si falta. */ r?: number; /** Radianes por segundo que se corrige hacia quien juega. */ sigue?: number; /** Radianes por segundo que dobla sola. */ gira?: number; /** Revienta donde pegue. */ estalla?: { r: number; dano: number }; /** El mal que deja si pega: ver males.ts. */ mal?: Mal; /** Es un cebo: devolverla sale mal, hay que esquivarla. */ falsa?: boolean }
export interface Onda { c: V3; r: number; dio: boolean; dano?: number; hasta?: number }

export const TALLA: Record<Clave, { radio: number; alto: number; mira: number }> = { enjambre: { radio: 0.42, alto: 1.8, mira: 1 }, tirador: { radio: 0.5, alto: 2.1, mira: 1.45 }, guardian: { radio: 0.8, alto: 2.7, mira: 1.5 }, vigia: { radio: 0.6, alto: 1.2, mira: 0.6 },
  plomada: { radio: 0.7, alto: 1.4, mira: 0.7 }, zarza: { radio: 0.6, alto: 1.7, mira: 0.9 }, arpia: { radio: 0.6, alto: 1, mira: 0.5 }, mortero: { radio: 0.75, alto: 1.7, mira: 0.9 },
  anguila: { radio: 0.55, alto: 1, mira: 0.5 }, rondana: { radio: 0.7, alto: 1.5, mira: 0.8 },
  muela: { radio: 0.7, alto: 1.6, mira: 0.8 }, devana: { radio: 0.65, alto: 1.7, mira: 0.8 }, guiverno: { radio: 0.9, alto: 1.9, mira: 0.9 }, desvelado: { radio: 0.6, alto: 1.9, mira: 1.2 }, coro: { radio: 0.85, alto: 2, mira: 1 }, nodriza: { radio: 0.9, alto: 3.5, mira: 2.7 }, tinaja: { radio: 0.35, alto: 0.85, mira: 0.45 }, gong: { radio: 0.8, alto: 2.3, mira: 1.25 },
  alfil: { radio: 0.55, alto: 2.5, mira: 1.4 }, tintero: { radio: 0.7, alto: 1.5, mira: 0.75 }, gota: { radio: 0.35, alto: 0.7, mira: 0.35 }, estatica: { radio: 0.6, alto: 1.5, mira: 0.8 }, sahumador: { radio: 0.55, alto: 2.2, mira: 1.3 }, rezagado: { radio: 0.45, alto: 1.8, mira: 1 }, seta: { radio: 0.9, alto: 1.7, mira: 0.9 }, armazon: { radio: 0.45, alto: 1.95, mira: 1.1 }, calamar: { radio: 0.6, alto: 1.4, mira: 0.7 }, semaforo: { radio: 0.5, alto: 2.4, mira: 1.7 }, cerrojo: { radio: 0.65, alto: 1.5, mira: 0.75 }, farsante: { radio: 0.45, alto: 2, mira: 1.1 },
  ratero: { radio: 0.55, alto: 1.8, mira: 0.95 }, gato: { radio: 0.42, alto: 0.6, mira: 0.3 }, preso: { radio: 0.75, alto: 2.2, mira: 1.1 }, caldero: { radio: 0.62, alto: 1.15, mira: 0.6 }, campana: { radio: 2.6, alto: 5.6, mira: 2.6 }, fraguador: { radio: 2.3, alto: 7, mira: 3.4 }, veleta: { radio: 1.9, alto: 3, mira: 1.5 }, astro: { radio: 2.1, alto: 4.2, mira: 2.1 }, tipografa: { radio: 2.4, alto: 6.6, mira: 3.2 }, aerostato: { radio: 2.4, alto: 6.6, mira: 4.2 }, ancla: { radio: 2, alto: 6, mira: 3.6 }, juez: { radio: 2.1, alto: 4.8, mira: 2.6 }, nucleo: { radio: 1.1, alto: 2.2, mira: 1.1 }, dia: { radio: 3.2, alto: 6.4, mira: 3.2 } };

export class Enemigo {
  id: number; k: Clave; pos: V3; vel = v3(); yaw = 0; vida: number; vidaMax: number; radio: number; alto: number; tramo: number;
  estado: Estado = 'nace'; t = 0; quema = 0; enSuelo = false; pisado: Solido | null = null;
  /** 0..1: cuánto lleva cargado el ataque. Lo dibuja el relleno de aviso. */
  aviso = 0; /** Cuándo le pegó por última vez cada uno de los dos. */ toco = -9; tocoAmigo = -9; /** De quién fue el último golpe que llegó de otra computadora. */ tocoDe = 0; golpeado = 9; lado = 1; tSalto = 0; sinVer = 0; tiros = 0; arriba = 0; blanco = v3();
  elite: Elite = 0; jefe = false; /** Segundos que queda abierto: recibe más daño. */ abierto = 0; /** Fuego encima (mejora brasa). */ arde = 0; ardeDano = 0; tArde = 0;
  rayo: { hasta: V3; quema: boolean; dentro: number } | null = null;
  /** Instinto: por dónde huye, si ve al jugador, cuánto hace que no lo ve ni logra pegarle, su último recurso y cuánto le queda plantado. */ huye: V3 | null = null; ve = true; ciego = 0; harto = 0; ultimo = 0; planta = 0; tPlanta = 0; tOlfato = 0;
  meta: V3 | null = null; /** Al rojo: tocar el agua lo quiebra, y pasado el quiebre se vuelve a calentar. */ rojo = false; ardiente = false; /** Segundos que queda frágil. */ quiebre = 0; /** El riel por el que anda (rondana). */ via: { r: Riel; s: number; dir: 1 | -1 } | null = null;
  /** No pelea ni cuenta como enemigo: un caldero, una tinaja, un gong. */ neutro = false; /** Segundos a paso de luna. */ lento = 0; /** De a dos, a quién se lo reserva un definitivo: el número de esa persona en el grupo más uno (1 es quien manda). Casi no se mueve y nadie más lo lastima (`reservar` en cine.ts). */ marca = 0; tMarca = 0; /** El golpe de otro definitivo que llegó mientras tanto: entra al soltarlo. */ espera: (() => void)[] = []; /** Cuánto se deja ver antes de moverse, al entrar en escena. */ saluda = 0; /** Segundos que defiende su andamio antes de bajarse a buscar pelea. */ guarda = 0; /** Desde qué altura entra en escena; solo se ve, el cuerpo ya está en su lugar. */ cae = 0; /** Segundos que lo sigue cubriendo el hilo de una devanadera. */ hilado = 0; /** Por dónde pasó quien juega: el rezagado lo repite. */ huellas: V3[] = []; /** A quiénes tiene atados (devanadera). */ atados: number[] = []; /** Vuelo que le queda después de una patada, cuánto lleva y cuántos choques tiene la cadena. */ lanzado = 0; vuela = 0; vez = 0; /** Segundos que queda de rodillas, y si ya le pasó. */ rendido = 0; rindio = false; /** Cuánto falta para que se deje abrir otra vez. */ firme = 0; /** El Día: 0..1, cuántas pesas le sostienen todavía los párpados. */ traba = 1; /** El último lugar donde estuvo bien parado, y si ya le tocó calcular mal un salto: ver pisada.ts. */ pie: V3 | null = null; tropezo = false; /** Cuánto lleva a otra altura que quien juega. */ lejos = 0; /** Jefe asomado en una subida: molesta de lejos y nada lo hiere (asalto.ts). */ asoma = false; /** 1 mientras miente un golpe. */ amaga = 0;
  constructor(id: number, k: Clave, pos: V3, tramo: number, vida = 1, elite: Elite = 0) { this.elite = elite; if (elite) vida *= elite === 4 ? N.elite.capoVida[k] ?? 6 : elite === 3 ? 3.2 : 1.9; this.id = id; this.k = k; this.pos = copia(pos); this.tramo = tramo; const T = TALLA[k]; const s = elite === 4 ? N.elite.capo : 1; this.radio = T.radio * s; this.alto = T.alto * s; this.vida = this.vidaMax = N[k].vida * vida; this.lado = id % 2 ? 1 : -1; }
  get centro(): V3 { return v3(this.pos.x, this.pos.y + TALLA[this.k].mira * (this.elite === 4 ? N.elite.capo : 1), this.pos.z); }
  get frente(): V3 { return v3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  pasa(e: Estado): void { this.estado = e; this.t = 0; }
  aturdir(): void { if (this.jefe) { this.abierto = Math.max(this.abierto, 0.8); return; } this.pasa('aturdido'); this.aviso = 0; this.rayo = null; }
  /** ¿El escudo del guardián cubre un golpe que llega desde `desde`? */
  cubre(desde: V3): boolean {
    if (this.k !== 'guardian' || this.estado === 'aturdido' || desde.y > this.pos.y + this.alto + 0.5) return false;
    return Math.abs(difAng(Math.atan2(desde.x - this.pos.x, desde.z - this.pos.z), this.yaw)) < N.guardian.escudo;
  }

  tick(g: Partida, dt: number): void { if (this.asoma) { this.golpeado += dt; return; }
    if (this.elite === 2) dt *= 1.35; this.abierto = Math.max(0, this.abierto - dt); this.t += dt; this.quema -= dt; this.golpeado += dt; this.tSalto -= dt; this.firme -= dt; this.hilado -= dt; if (this.estado !== 'nace') this.guarda -= dt; if (this.quiebre > 0) { this.quiebre -= dt; if (this.quiebre <= 0) this.rojo = this.ardiente; }
    if (this.lanzado > 0) { rodar(g, this, dt); return; } if (this.k === 'ratero') { huir(this, g, dt); return; } if (this.k === 'gato') { dormir(this, g, dt); return; } if (this.neutro) { this.aviso = this.k === 'gong' ? lim(this.t / N.gong.cada, 0, 1) ** 4 * 0.6 : this.k === 'tinaja' ? 1 : 0.6; this.frena(dt, 7); this.cuerpo(g, dt); return; } if (this.rendido > 0) { aguardar(g, this, dt); return; }
    const j = g.jugador, d = resta(j.pos, this.pos), dh = largoH(d);
    if (this.estado === 'nace') { this.yaw = Math.atan2(d.x, d.z); const T = N.director.aviso * 0.72; if (this.cae && this.t >= T && this.t - dt < T) g.ev('planta', { p: copia(this.pos), k: this.k, vuela: VOLADOR.has(this.k) }); if (this.t > N.director.aviso + this.saluda) { this.cae = 0; this.pasa('sigue'); } return; }
    if (this.estado === 'aturdido' && this.t > 1.1) this.pasa('sigue');
    if (instinto(this, g, dt, d, dh)) return;
    if (this.k === 'vigia') { this.vigia(g, dt, d, dh); return; }
    const mente = MENTES[this.k]; if (mente) { mente(this, g, dt, d, dh); return; }
    if (this.estado !== 'aturdido') { if (this.k === 'enjambre') this.enjambre(g, dt, d, dh); else if (this.k === 'tirador') this.tirador(g, dt, d, dh); else this.guardian(g, dt, d, dh); }
    else this.frena(dt, 8);
    this.cuerpo(g, dt);
  }
  /** Un objeto que ya se asentó se queda quieto hasta que algo lo mueva o le falte el piso: si no, la gravedad y el piso se lo pelean. */ private apoyo: Solido | null = null; private asienta = 0;
  cuerpo(g: Partida, dt: number): void {
    if (this.neutro) { const quieto = Math.hypot(this.vel.x, this.vel.z) < 0.05 && this.vel.y < 0.5 && this.vel.y > -3; if (this.apoyo && quieto && this.apoyo.on) { this.vel.y = 0; return; } this.apoyo = null; this.asienta = quieto ? this.asienta + dt : 0; }
    this.vel.y -= N.aire.gravedad * dt; const cs: Contacto[] = []; mover(g.mundo, this, dt, cs);
    const p = cs.find((c) => c.n.y > N.cuerpo.pisoMinY); this.enSuelo = !!p; this.pisado = p?.s ?? null; if (this.neutro && p && !p.s.movil && this.asienta > 0.25) this.apoyo = p.s;
    if (p && this.estado === 'salta' && this.t > 0.12) { if (this.k === 'guardian') this.impacto(g); else this.pasa('sigue'); }
    if (this.estado === 'salta' && this.t > 3) this.pasa('sigue'); alBorde(g, this); bajar(g, this, dt);
  }
  /** Vuelo: tiende a un punto con suavidad y sin atravesar piedra. */
  volar(g: Partida, quiere: V3, vel: number, dt: number, agil = 2.5): void {
    const u = resta(quiere, this.pos), l = largo(u); this.vel = mezcla(this.vel, por(u, Math.min(vel, l * 1.6) / Math.max(l, 0.01)), Math.min(1, agil * dt)); const cs: Contacto[] = []; mover(g.mundo, this, dt, cs); if (cs.length && l > 4) this.lado = -this.lado; if (cs.length > 3) despenetrar(g.mundo, this, [], false);
  }
  frena(dt: number, k: number): void { if (!this.enSuelo) return; const f = Math.max(0, 1 - k * dt); this.vel.x *= f; this.vel.z *= f; }
  girar(d: V3, vel: number, dt: number): void { const o = Math.atan2(d.x, d.z); this.yaw += lim(difAng(o, this.yaw), -vel * dt, vel * dt); }
  /** Salto balístico hasta un punto. Devuelve false si no llega. */
  saltarA(q: V3, tope: number): boolean { if (this.guarda > 0 && q.y < this.pos.y - 2) return false;
    const g = N.aire.gravedad, dy = q.y - this.pos.y, alto = Math.max(dy, 0) + 1.4, vy = Math.sqrt(2 * g * alto); if (vy > tope + 6) return false;
    const T = (vy + Math.sqrt(Math.max(0, vy * vy - 2 * g * dy))) / g, dh = distH(q, this.pos), vh = dh / Math.max(T, 0.1); if (vh > tope + 5) return false;
    const u = unidadH(resta(q, this.pos)); this.vel = v3(u.x * vh, vy, u.z * vh); this.enSuelo = false; this.pasa('salta'); this.tSalto = 1.6; this.yaw = Math.atan2(u.x, u.z); return true;
  }
  /** Rumbo libre de paredes y de bordes; null si no hay por dónde. */
  rumbo(g: Partida, d: V3): V3 | null {
    const o = v3(this.pos.x, this.pos.y + 0.7, this.pos.z), a = Math.atan2(d.x, d.z);
    for (const k of [0, 0.7 * this.lado, -0.7 * this.lado, 1.5 * this.lado, -1.5 * this.lado]) {
      const u = v3(Math.sin(a + k), 0, Math.cos(a + k)); if (g.mundo.rayo(o, u, 1.4 + this.radio, 0.1)?.n.y! < 0.5 || arriesga(g, this.tramo, mas(this.pos, u, 1.5), this.radio)) continue;
      if (!suelo(g, this.tramo, mas(this.pos, u, 1.3))) continue; if (k) this.lado = Math.sign(k); return u;
    }
    return null;
  }
  caminar(g: Partida, d: V3, vel: number, dt: number, acel: number): boolean {
    const u = this.rumbo(g, d); if (!u) { this.frena(dt, 9); return false; }
    let w = por(u, vel);
    for (const o of g.enemigos) if (o !== this && !VOLADOR.has(o.k) && o.lanzado <= 0) { const r = resta(this.pos, o.pos), l = largoH(r), s = N.enjambre.separa + this.radio; if (l < s && l > 0.01 && Math.abs(r.y) < 2) w = suma(w, v3((r.x / l) * (s - l) * 4, 0, (r.z / l) * (s - l) * 4)); }
    if (this.enSuelo) { const k = Math.min(1, acel * dt); this.vel.x += (w.x - this.vel.x) * k; this.vel.z += (w.z - this.vel.z) * k; } return true;
  }

  private enjambre(g: Partida, dt: number, d: V3, dh: number): void {
    const E = N.enjambre, j = g.jugador;
    if (this.estado === 'sigue') {
      this.aviso = 0; this.girar(d, 12, dt);
      if (dh < E.alcance && Math.abs(d.y) < 1.7 && g.turnoDeCuerpo()) { this.pasa('prepara'); return; }
      if (dh < E.ronda && Math.abs(d.y) < 2.5 && !g.turnoDeCuerpo()) { const u = unidadH(d), k = (dh - E.ronda * 0.85) * 0.6; this.caminar(g, v3(u.x * k - u.z * this.lado, 0, u.z * k + u.x * this.lado), E.velocidad * 0.5, dt, 7); return; } // sin turno, ronda
      const camina = this.caminar(g, d, E.velocidad * lim(dh / 3, 0.5, 1) * g.ritmo, dt, 9);
      if (this.enSuelo && this.tSalto <= 0 && (d.y > 1.6 || !camina || (d.y < -3 && dh < 12)) && (dh < 17 || !camina)) { this.tSalto = 0.5; if (!brincar(g, this, E.saltoMax)) this.tSalto = 1.1; }
    } else if (this.estado === 'salta') { if (dh < 2.9 && Math.abs(d.y) < 1.6 && this.t > 0.25 && suelo(g, this.tramo, this.pos)) this.pasa('prepara'); }
    else if (this.estado === 'prepara') { this.frena(dt, 10); this.girar(d, 6, dt); this.aviso = Math.min(1, this.t / E.prepara); if (this.t >= E.prepara) { const f = this.frente; if (this.enSuelo) { this.vel.x = f.x * E.embestida; this.vel.z = f.z * E.embestida; } this.pasa('golpe'); this.tiros = 0; g.ev('tajo-enemigo', { p: this.centro }); } }
    else if (this.estado === 'golpe') { if (!this.tiros && dh < E.alcance + 0.25 && Math.abs(d.y) < 1.7) { this.tiros = 1; if (g.clase.para(g, this)) { this.vel = por(this.frente, -8); this.aturdir(); return; } g.herir(E.dano, this.centro, 'enjambre'); } if (this.t > 0.16) { this.aviso = 0; this.pasa('recupera'); } }
    else if (this.estado === 'recupera') { this.frena(dt, 7); if (this.t > E.recupera) this.pasa('sigue'); }
  }

  private tirador(g: Partida, dt: number, d: V3, dh: number): void {
    const E = N.tirador, j = g.jugador, ve = g.mundo.libre(this.centro, j.centro); this.frena(dt, 9); this.girar(d, 7, dt); this.sinVer = ve ? 0 : this.sinVer + dt;
    if (this.estado === 'salta') return;
    if (this.estado === 'sigue' || this.estado === 'recupera') {
      this.aviso = 0; const cambia = this.sinVer > 1.4 || (dh < E.muda && Math.abs(d.y) < 4) || this.tiros >= 3;
      if (this.enSuelo && this.tSalto <= 0 && cambia) { this.tSalto = 1; this.tiros = 0; const p = g.percha(this); if (p && this.saltarA(p, 15)) return; }
      if (ve && this.t > E.espera && largo(d) < E.alcance && g.turnoDeTiro()) this.pasa('prepara');
    } else if (this.estado === 'prepara') {
      this.aviso = Math.min(1, this.t / E.carga); if (!ve && this.t < E.carga * 0.6) { this.pasa('sigue'); return; }
      if (this.t >= E.carga) { conjurar(g, this); this.tiros++; this.aviso = 0; this.vel = mas(this.vel, this.frente, -3); this.pasa('sigue'); }
    }
  }

  private guardian(g: Partida, dt: number, d: V3, dh: number): void {
    const E = N.guardian, j = g.jugador; if (this.estado === 'salta') return;
    this.arriba = d.y > E.saltoDesde || dh > 16 ? this.arriba + dt : 0;
    if (this.estado === 'sigue') {
      this.aviso = 0; this.girar(d, E.giro, dt); const mira = Math.abs(difAng(Math.atan2(d.x, d.z), this.yaw)) < 0.5;
      if (mira && dh > 4) this.caminar(g, d, E.velocidad * g.ritmo, dt, 5); else this.frena(dt, 6);
      if (this.arriba > 2.2 && this.enSuelo && dh < 24 && Math.abs(d.y) < 11) { this.blanco = copia(j.pos); if (brincar(g, this, 13, 1)) { this.arriba = 0; g.ev('yunque', { p: copia(this.pos) }); return; } this.arriba = 1; }
      if (dh < E.rango && Math.abs(d.y) < 3 && mira) this.pasa('prepara');
    } else if (this.estado === 'prepara') { this.frena(dt, 9); this.aviso = Math.min(1, this.t / E.prepara); if (this.t >= E.prepara) this.impacto(g); }
    else if (this.estado === 'recupera') { this.frena(dt, 9); this.aviso = 0; if (this.t > E.recupera) this.pasa('sigue'); }
  }
  private impacto(g: Partida): void { this.aviso = 0; this.pasa('recupera'); g.ondas.push({ c: copia(this.pos), r: 0.8, dio: false }); g.ev('onda', { p: copia(this.pos) }); }

  private vigia(g: Partida, dt: number, d: V3, dh: number): void {
    const E = N.vigia, j = g.jugador; this.yaw = Math.atan2(d.x, d.z);
    const lento = this.estado === 'golpe' ? 0.25 : 1, a = g.t * 0.35 * this.lado + this.id, quiere = v3(j.pos.x + Math.sin(a) * 13, j.pos.y + E.altura + Math.sin(g.t * 1.3 + this.id) * 0.8, j.pos.z + Math.cos(a) * 13), u = resta(quiere, this.pos), l = largo(u);
    const w = this.estado === 'aturdido' ? v3(0, -3, 0) : por(u, Math.min(E.velocidad * g.ritmo, l) * lento / Math.max(l, 0.01)); this.vel = mezcla(this.vel, w, Math.min(1, 2.5 * dt));
    const cs: Contacto[] = []; mover(g.mundo, this, dt, cs); if (cs.length && l > 4) this.lado = -this.lado; if (cs.length > 3) despenetrar(g.mundo, this, [], false);
    if (this.estado === 'aturdido') return; const ve = g.mundo.libre(this.centro, j.centro), o = this.centro;
    if (this.estado === 'sigue') { this.aviso = 0; this.rayo = null; if (ve && this.t > E.espera && dh < E.alcance && g.turnoDeTiro()) { this.pasa('prepara'); this.blanco = copia(j.centro); } }
    else if (this.estado === 'prepara') { this.aviso = Math.min(1, this.t / E.carga); this.sigueBlanco(j.centro, E.sigue * 1.4, dt); this.rayo = { hasta: this.punta(g, o), quema: false, dentro: 0 }; if (this.t >= E.carga) { this.pasa('golpe'); g.ev('rayo', { p: o }); } }
    else if (this.estado === 'golpe') {
      this.aviso = 1; this.sigueBlanco(j.centro, E.sigue, dt); const h = this.punta(g, o), r = this.rayo!; r.hasta = h; r.quema = true;
      const toca = Math.min(aSegmento(j.centro, o, h).d, aSegmento(v3(j.pos.x, j.pos.y + 0.4, j.pos.z), o, h).d) < E.radio + j.radio; r.dentro = toca ? r.dentro + dt : 0;
      if (r.dentro > E.quema) { r.dentro = 0; g.herir(E.dano, null, 'rayo'); } if (this.t > E.fuego) { this.rayo = null; this.pasa('sigue'); }
    }
  }
  private sigueBlanco(q: V3, vel: number, dt: number): void { const u = resta(q, this.blanco), l = largo(u); this.blanco = l < vel * dt ? copia(q) : mas(this.blanco, u, (vel * dt) / l); }
  private punta(g: Partida, o: V3): V3 { const u = unidad(resta(this.blanco, o)), h = g.mundo.rayo(o, u, N.vigia.alcance); return mas(o, u, h ? h.t : N.vigia.alcance); }
}

/** Ondas del guardián: corren por el piso donde nacieron; se saltan. */
export function moverOndas(g: Partida, dt: number): void {
  const E = N.guardian, j = g.jugador;
  for (const o of g.ondas) { o.r += E.onda * dt; if (o.dio) continue; const r = distH(j.pos, o.c), dy = j.pos.y - o.c.y; if (Math.abs(r - o.r) < 0.9 && dy < E.ondaAlto && dy > -1) { o.dio = true; g.herir(o.dano ?? E.dano, o.c, 'onda'); } else if (Math.abs(r - o.r) < 0.9 && dy < 3 && dy >= E.ondaAlto) { o.dio = true; g.estilo.sumar(g, 'onda', 60); } }
  g.ondas = g.ondas.filter((o) => o.r < (o.hasta ?? E.ondaRadio));
}
export const apunta = (a: V3, b: V3, dir: V3): number => { const u = unidad(resta(b, a)); return Math.acos(lim(punto(u, dir), -1, 1)); };
