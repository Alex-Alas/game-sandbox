// La partida: junta castillo, jugador, clase, enemigos, director, mejoras, estilo y reloj. Avanza en pasos fijos de 1/120 s.
// Todo lo que pasa sale como suceso en `sucesos`; render, sonido y menús solo leen, nunca escriben.
import { derrocar } from './presos.ts';
import { encaminar } from './disparos.ts';
import { asomarse } from './intemperie.ts';
import { Blancos, type Socio } from './pareja.ts';
import { mareaEn, type Agua } from './agua.ts';
import { Azar } from './azar.ts';
import { alzar, brotar, generar, infinito, levantar, podar, tramoEn, type Castillo, type Levantado, type Peligro } from './castillo.ts';
import { ajeno, cortar, espera, lado, soltar, type Cine } from './cine.ts';
import { nuevaClase, PATEA, type Clase, type ClaseId } from './clases.ts';
import type { Mundo } from './colision.ts';
import { Director, firme } from './director.ts';
import { Enemigo, moverOndas, VOLADOR, type Bola, type Clave, type Elite, type Jefazo, type Onda } from './enemigos.ts';
import { Estilo, MOVIMIENTOS } from './estilo.ts';
import { efecto } from './casa.ts';
import type { Jefe } from './jefes.ts';
import { Prestada, sacudir } from './prestadas.ts';
import { BOTONES, Jugador, quieto, type Entrada, type Suceso } from './jugador.ts';
import { MEJORAS, Mejoras, mejora, paraNivel, type Motivo, type Oferta } from './mejoras.ts';
import { jurar, premioDe, type JuramentoId } from './juramentos.ts';
import { N } from './numeros.ts';
import { aSegmento, moverPeligros, sufrir } from './peligros.ts';
import { buscarSello, eslabonar, probar, type Prueba } from './sellos.ts';
import { atropellar, NEUTRO, sembrar, tocar } from './objetos.ts';
import { peso, type Evento } from './raros.ts';
import { despedir, Patada, pisar, rendir } from './patada.ts';
import { clave } from './motes.ts';
import { cobrar, despertar, entrarSala, rearmar, sonar, type Presagio } from './presagio.ts';
import type { Riel } from './rieles.ts';
import { desarma, gotear } from './foraneos.ts';
import { dondeNace } from './pisada.ts';
import { aSalvo, callar, crecer, entrarTorre, tramar, type Asalto, type Torre } from './asalto.ts';
import { anochecer, finalNuevo, type Final } from './hardline.ts';
import { cobrarPlanchas, duele, frena, ofrecerGrabado, ofrecerReimpresion, reimprimir } from './grabados.ts';
import { cobrarGolpe, empujar, oir, sinergiar, sinergiaNueva } from './sinergias.ts';
import { aliviar, aquejar, enredar, malDe, sano, sanar, type Estado } from './males.ts';
import { lienzoDe, REGLA, turno, type LienzoId, type Regla } from './lienzos.ts';
import { copia, dist, largo, lim, mas, por, punto, resta, unidad, v3, type V3 } from './vec.ts';
import { moverZonas, type Zona, type ZonaNueva } from './zonas.ts';

export const DT = 1 / 120;
export interface Sucedido { t: string; d: Record<string, any> }
export type Fin = 'gano' | 'murio' | 'tiempo';
/** Cuánto pega, aguanta y apura el castillo. */
export interface Dificultad { id: string; dano: number; vida: number; ritmo: number; gasto: number; creditos: number; premio: number; /** Cuánto más estilo pide cada mejora. */ forja: number; /** Cuánto se ensañan los jefes: menos aviso, más seguido. De 0 a 2. */ furia: number; /** Cuánto se endurece todo por cada jefe vencido. */ cuesta: number }
/** Cuántas veces entra `cuesta` según los jefes vencidos. El escalón está después del segundo: con las cartas de media partida, el tercero salía gratis (medido con tests/piloto-dificultad.mjs). */ const SUBE = [0, 1, 4, 4, 8.5];
export const DIFICULTADES: Dificultad[] = [
  { id: 'SUSURRO', dano: 0.5, vida: 0.8, ritmo: 0.55, gasto: 0.6, creditos: 0.8, premio: 0.8, forja: 0.85, furia: 0, cuesta: 0 }, { id: 'GRITO', dano: 1, vida: 1, ritmo: 1, gasto: 1, creditos: 1, premio: 1, forja: 1.7, furia: 0, cuesta: 0 },
  { id: 'MOTÍN', dano: 1.35, vida: 1.3, ritmo: 1.12, gasto: 1.12, creditos: 1.25, premio: 1.4, forja: 4.5, furia: 1, cuesta: 0.26 }, { id: 'REVUELTA', dano: 1.8, vida: 1.65, ritmo: 1.22, gasto: 1.25, creditos: 1.5, premio: 2, forja: 7, furia: 2, cuesta: 0.36 },
];
export interface Opciones { /** Qué jefe espera en su arena, para probarlo; si falta, lo dice la semilla. */ jefe?: Jefazo; /** Cada sala en su mundo: ver lienzos.ts. */ mundos?: boolean; /** Todo el castillo en uno solo, para mirarlo. */ lienzo?: LienzoId; /** Empieza eligiendo uno de los regalos de la puerta. */ don?: boolean; /** De paseo por el museo: nada se gana, se vende ni se sella. */ paseo?: boolean; semilla: number; clase: ClaseId; arma?: number; /** Qué lleva en el botón secundario y en el especial: ver KIT en clases.ts. */ kit?: readonly number[]; dificultad?: number; infinito?: boolean; /** Un golpe y se vuelve a la puerta: ver presagio.ts. */ presagio?: boolean; /** Reglas que se impuso: ver juramentos.ts. */ juramentos?: readonly string[]; /** Fecha, si es el castillo del día. */ diario?: string; /** Mejoras con candado que ya se ganaron. */ abiertas?: string[]; /** Altura a batir en el infinito. */ record?: number; castillo?: Castillo; conEnemigos?: boolean; /** Niveles comprados en la despensa y velas prestadas: ver casa.ts. */ casa?: readonly number[]; ayuda?: number; /** Qué dice el cartel de una salida que no da a otra sala. */ cartel?: { nombre: string; texto: string } }
export const VALOR: Record<Clave, number> = { enjambre: 60, tirador: 100, vigia: 130, guardian: 200, plomada: 130, zarza: 110, arpia: 110, mortero: 130, anguila: 110, rondana: 140, guiverno: 160, muela: 130, devana: 140, desvelado: 120, coro: 150, nodriza: 220, alfil: 140, tintero: 110, gota: 25, estatica: 130, sahumador: 150, rezagado: 130, seta: 120, armazon: 130, calamar: 120, semaforo: 130, cerrojo: 130, farsante: 140, caldero: 0, tinaja: 0, gong: 0, ratero: 0, gato: 0, preso: 0, fraguador: 900, veleta: 1100, campana: 1250, astro: 1400, tipografa: 1100, aerostato: 1300, ancla: 1450, juez: 1700, nucleo: 200, dia: 2000 };

export class Partida {
  semilla: number; castillo: Castillo; lev: Levantado; mundo: Mundo; jugador: Jugador; clase: Clase; dif: Dificultad; infinito: boolean; record: number; readonly o: Opciones;
  enemigos: Enemigo[] = []; bolas: Bola[] = []; ondas: Onda[] = []; zonas: Zona[] = []; director: Director; estilo = new Estilo(); jefe: Jefe | null = null; final: Final | null = null;
  /** La marea, 0 baja y 1 alta, igual en todo el castillo. `mareaFija` la clava en un nivel (jefe); `mareaRitmo` la apura. */
  marea = 0; mareaFija: number | null = null; mareaRitmo = 1; /** El ritmo de siempre en esta partida. */ mareaBase = 1; private tMarea = 0; private mareaVa = 0;
  /** Los juramentos de esta partida. */ jura: ReadonlySet<JuramentoId>; /** Cuánto falta para que el piso queme (juramento del brasero), de 0 a 1. */ brasero = 0; /** La sala sellada en curso. */ prueba: Prueba | null = null;
  mejoras: Mejoras; /** La lleva el tutorial: es un paseo, pero con flecha de salida. */ guiada = false; oferta: Oferta | null = null; private porOfrecer: Motivo[] = []; nivel = 1; az: Azar;
  t = 0; reloj = N.reloj.inicio; escala = 1; /** Segundos reales que faltan de cámara lenta: el último golpe de una sala. */ remate = 0; congelado = 0; dtReal = DT; ritmo = 1; conEnemigos: boolean; conReloj = true;
  tramo = 0; paso = 0; visitados: number[] = [0]; fin: Fin | null = null; tFin = 0;
  bajas = 0; xp = 0; alturaMax = 0; caidas = 0; parrys = 0; danoRecibido = 0; velMax = 0; jefes = 0; muestras: number[] = []; causa = '';
  /** La vida es el reloj. Heridas abiertas, por las que se va más rápido, y segundos que faltan para que cierren. */ heridas = 0; herida = 0;
  /** Lo que el jugador repite de más: los enemigos lo aprenden. */ mania = { patada: 0, corte: 0 }; /** Salas vencidas, y bajas seguidas para el hambre. */ salas = 0; saciado = 0; tSaciado = 0;
  /** La noche lo devuelve: de dónde a dónde lo trae después de una caída. */ rescate: { t: number; dura: number; a: V3; b: V3; /** Camino que desanda, si está soñando. */ pista?: V3[] } | null = null;
  /** El sueño de la sala en curso; null en los otros modos. */ pres: Presagio | null = null;
  /** Mejoras con reloj propio: frenesí restante, escudo (1 = listo) y vueltas a la vida usadas. */ frenesi = 0; canto = 0; vueltas = 0; /** En grupo: se quedó sin tiempo y espera que alguien lo levante; hace cuánto, y cuántas veces ya volvió. */ caido = false; private tCaido = 0; tumbos = 0; /** De 0 a 1: cuánto falta para levantarse. */ roce = 0; private tRegalo = 0; tReino = 0;
  /** El número propio en el grupo: 0 es quien manda. */ yo = 0; /** Con quiénes se sube, y a quién se le está pegando cuando no es el jugador de acá. */ socios: Socio[] = []; private blancos = new Blancos(); /** Mayor que cero mientras pasa algo que le paga a todo el grupo. */ private comun = 0; ajeno: Socio | null = null; /** Bajas del compañero, y las que hicieron entre los dos. */ ajenas = 0; duos = 0; /** Del lado del invitado: los enemigos los mueve el anfitrión y los golpes se le mandan. */ eco: { mover(g: Partida, dt: number): void; golpe(en: Enemigo, d: number, tipo: string, dir: V3): void } | null = null;
  /** El mundo en el que está pintada la sala de ahora, y la regla que trae. */ lienzo: LienzoId = 'alba'; regla: Regla = REGLA.alba;
  /** Castigos que no son daño, y segundos desde el último desvío o patada de quien juega. */ males: Estado = sano(); reflejo = 9; /** Laboratorio: los golpes duelen, pero nadie se muere. */ practica = false; private apreto = false; /** El jefe que se escapó para arriba. */ asalto: Asalto | null = null; /** Lo que llevan contado las sinergias del personaje. */ sin = sinergiaNueva(); /** Planchas sin grabar, y golpes que entraron en la sala de ahora (grabados.ts). */ planchas = 0; golpesSala = 0; /** SIN FIN: veces que se volvió a empezar, y en qué paso fue la última. */ reimpresiones = 0; base = 0; /** La sala de tres pisos donde se está. */ torre: Torre | null = null; /** La tinta que sube en la cima. */ crecida: { tramo: number; y: number; tope: number; ola: number; /** Cuándo quemó por última vez. */ quemo: number } | null = null;
  /** El definitivo en curso: ver cine.ts. */ cine: Cine | null = null; patada = new Patada(); /** Lo que presta el mundo de ahora. */ presta = new Prestada(); azCaldero: Azar; azRaro: Azar; azPreso: Azar; /** Gente que salió de la jaula, por reino, y los tiranos que ya cayeron. */ gente: Partial<Record<LienzoId, number>> = {}; caidos = new Set<LienzoId>(); /** Veces que se vació una sala de jaulas. */ alzadas = 0; /** Jaulas abiertas en cada tramo. */ jaulas = new Map<number, number>(); /** Lo distinto que tiene la sala de ahora. */ rareza: Evento | null = null; /** Desde qué paso puede volver a salir cada uno. */ proximoRatero = 0; proximoGato = 0; /** Hora dorada: segundos que quedan con el reloj quieto, y los que faltan para poder repetirla. */ dorada = 0; tDorada = 0; private tCaldero = 0; /** Segundos de reloj quieto que quedan por haberle quebrado algo al jefe. */ calma = 0; /** Parries perfectos seguidos y segundos desde el último: repetirlos rinde cada vez menos. */ private tanda = 0; private tParry = 99; private paro = false;
  /** La primera persona del grupo, si hay. */ get socio(): Socio | null { return this.socios[0] ?? null; }
  /** Lo que se cobre adentro es de todo el grupo: cada quien lo suma a su reloj. */ paraTodos<T>(f: () => T, si = 1): T { const era = this.comun; this.comun = si; try { return f(); } finally { this.comun = era; } }
  /** Los que pelean: los calderos no cuentan. */ get rivales(): Enemigo[] { return this.enemigos.filter((e) => !e.neutro && !e.asoma); }
  /** Algo que pasa un instante después. */ trasUn(t: number, f: () => void): void { this.luego.push({ t, f }); }
  sucesos: Sucedido[] = []; private ids = 0; private seguro: { p: V3; yaw: number }; private tSeguro = 0; private fuera = 0; private turno = 0; private tMuestra = 0; private cada = 0.5; private cercanos: Peligro[] = []; private tCaida = 9; /** Lo que va a pasar en un rato. */ luego: { t: number; f: () => void }[] = []; private cortados = new Set<number>(); private superado = false; private rielado = 0;

  constructor(o: Opciones) {
    this.o = o; this.semilla = o.semilla; this.infinito = !!o.infinito; this.castillo = o.castillo ?? (o.infinito ? infinito(o.semilla) : generar(o.semilla)); this.lev = levantar(this.castillo, (i) => this.mundoDe(i)); this.mundo = this.lev.mundo; this.conEnemigos = o.conEnemigos ?? true; const casa = efecto(o.casa ?? [], o.ayuda), D = DIFICULTADES[o.dificultad ?? 1]; this.dif = { ...D, dano: D.dano * casa.dano, gasto: D.gasto * casa.gasto, vida: D.vida * casa.vida }; this.reloj += casa.reloj; this.ritmo = this.dif.ritmo; this.record = o.record ?? 0; this.jura = new Set(jurar(o.juramentos ?? [])); if (this.jura.has('marea')) this.mareaRitmo = this.mareaBase = N.juramento.marea; if (this.jura.has('hoja-corta')) this.reloj = N.juramento.hoja; this.az = new Azar(o.semilla * 53 + 11); this.azCaldero = new Azar(o.semilla * 71 + 29); this.azRaro = new Azar(o.semilla * 97 + 13); this.azPreso = new Azar(o.semilla * 53 + 41);
    const r = this.lev.rutas[0][0], a = r[0].p, b = r[1].p; this.jugador = new Jugador(v3(a.x, a.y + 0.05, a.z)); this.jugador.yaw = Math.atan2(b.x - a.x, b.z - a.z); this.mejoras = new Mejoras(o.clase, o.abiertas, o.kit, this.jura.has('ayuno') ? ['sangria', 'sanguijuela'] : []);
    this.seguro = { p: copia(this.jugador.pos), yaw: this.jugador.yaw }; this.clase = nuevaClase(o.clase, o.arma, o.kit); this.director = new Director(o.semilla); this.cerca(); if (o.presagio) { this.reloj = N.presagio.inicio; entrarSala(this, 0, this.seguro); } if (o.don && !o.presagio) this.porOfrecer.push('don'); if (casa.chispa) this.porOfrecer.push('nivel'); this.director.entrar(this, 0);
  }
  /** Cuántas veces pasó cada cosa en esta subida, sin lo que hizo el compañero. De acá sale el mote. */ cuenta: Record<string, number> = {}; private deOtro = false;
  ev: Suceso = (t, d = {}) => { this.sucesos.push({ t, d }); if (!d.eco && !this.deOtro) { const k = clave(t, d); this.cuenta[k] = (this.cuenta[k] ?? 0) + 1; if (t === 'muerte' && d.elite === 4) this.cuenta.capo = (this.cuenta.capo ?? 0) + 1; } if (MOVIMIENTOS.has(t)) this.estilo.mover(t); if (this.jugador.mods.sinergia && !d.eco && !this.deOtro) oir(this, t); };
  /** Saca y vacía los sucesos acumulados. */
  vaciar(): Sucedido[] { const s = this.sucesos; this.sucesos = []; return s; }

  tick(e: Entrada): void {
    const j = this.jugador; { const a = (e.alt && this.clase.id === 'cazador') || (e.patada && PATEA[this.clase.id]); this.reflejo = a && !this.apreto ? 0 : this.reflejo + DT; this.apreto = a; } if (this.caido) e = { ...quieto(), yaw: e.yaw, pitch: e.pitch }; e = enredar(this, e, DT); j.leer(e); this.dtReal = DT; if (this.fin) { this.tFin += DT; return; }
    if (this.oferta) return; if (this.congelado > 0) { this.congelado -= DT; return; }
    const P = this.pres; if (this.socios.length) { this.tRegalo -= DT; if (this.porOfrecer.length && !this.caido && this.tRegalo <= 0) this.regalo(this.porOfrecer.shift()!); } else if (this.porOfrecer.length && !this.rescate && (!P || P.hecha || P.libres > 0 || this.porOfrecer[0] === 'altar') && !this.clase.ocupa && this.escala === 1) { if (P && P.libres > 0) P.libres--; const M = this.porOfrecer.shift()!, o = M === 'grabado' ? ofrecerGrabado(this) : M === 'reimpresion' ? ofrecerReimpresion() : this.mejoras.ofrecer(M === 'don' ? this.azRaro : this.az, M, !!this.eco); if (o.ops.length) { this.oferta = o; this.ev('oferta', { motivo: o.motivo }); return; } }
    const dt = DT * this.escala * (this.remate > 0 ? N.acto.lento : 1); this.remate -= DT; this.t += dt; j.gracia -= dt; this.turno -= dt; this.tCaida += dt; this.frenesi = Math.max(0, this.frenesi - dt); j.prisa = (this.frenesi > 0 ? 1 + j.mods.frenesi : 1) * (1 + N.flujo.velocidad * this.estilo.flujo) * this.regla.prisa * (this.males.de.plomo ? 0.62 : 1); sanar(this, dt); if (j.mods.sinergia) sinergiar(this, dt); if (j.mods.escudo) this.canto = Math.min(1, this.canto + (dt * j.mods.escudo) / N.mejora.escudo);
    this.subir(dt); moverPeligros(this.cercanos, this.t, dt, this.marea);
    this.mania.patada = Math.max(0, this.mania.patada - dt * 0.42); this.mania.corte = Math.max(0, this.mania.corte - dt * 1.3); if (this.herida > 0 && (this.herida -= dt) <= 0) { this.heridas = 0; this.ev('cierra'); } if (this.tSaciado > 0 && (this.tSaciado -= dt) <= 0) this.saciado = 0;
    if (P && !this.rescate) sonar(this, dt); if (this.rescate) { cortar(this); this.traer(dt); } else { if (!this.cine) this.presta.tick(this, dt); if (this.clase.ocupa) { j.tBuffer += dt; j.tAire += dt; j.riel = null; j.barra = null; } this.clase.tick(this, e, dt); if (this.fin) return; if (PATEA[this.clase.id]) this.patada.tick(this, dt); this.alMoverse(); this.dorar(dt);
    sufrir(this, this.cercanos, dt); } if (this.luego.length) { const l = this.luego; this.luego = []; const q = l.filter((x) => { x.t -= dt; if (x.t > 0) return true; x.f(); return false; }); this.luego = q.concat(this.luego); } // lo que nace adentro espera su turno
   
    const jauria = (this.jura.has('veloces') ? N.juramento.jauria : 1) * (this.rareza === 'noche' ? N.evento.noche : 1) * this.regla.ritmo; this.jugador.liviano = peso(this) * this.regla.pesa; if (this.jura.has('suelo')) this.pisar(dt); if (this.eco) this.eco.mover(this, dt); else this.paraTodos(() => { for (const en of this.enemigos) { if (en.vida <= 0 || (en.jefe && !this.enemigos.includes(en))) continue; if (en.marca && (en.tMarca -= dt) <= 0) soltar(en); const q = dt * jauria * (en.marca ? N.cine.preso : en.lento > 0 ? 0.16 : 1); if (en.marca) en.golpeado += dt - q; else if (en.lento > 0) { en.lento -= dt; en.golpeado += dt - q; } const quien = this.socios.length ? this.blancos.elige(this, en) : null; if (quien) quien.delante(this, () => en.tick(this, q)); else en.tick(this, q); if (en.arde > 0 && !en.marca) this.arder(en, dt); } }); if (!this.eco) this.separar(dt); atropellar(this); moverOndas(this, dt); moverZonas(this, dt); this.moverBolas(dt); this.paraTodos(() => { if (!this.eco) { this.director.tick(this, dt); this.reponer(dt); } if (this.torre) tramar(this, dt); if (this.final) { anochecer(this, dt); crecer(this, dt); } else this.crecida = null; }); this.estilo.tick(this, dt); this.juntar(); if (this.prueba) probar(this, dt); else if (!this.rescate) { this.ubicar(dt); if (!this.o.paseo) buscarSello(this); }
    this.enemigos = this.enemigos.filter((x) => { if (x.vida > 0 && x.pos.y > j.pos.y - 160) return true; if (x.jefe && x.vida > 0) { x.pos.y = j.pos.y + 6; return true; } return false; });
    this.velMax = Math.max(this.velMax, j.rapidez); this.alturaMax = Math.max(this.alturaMax, j.pos.y); if (this.record > 5 && !this.superado && this.alturaMax > this.record) { this.superado = true; this.ev('record', { p: copia(j.pos) }); }
    this.tMuestra -= dt; if (this.tMuestra <= 0) { this.tMuestra = this.cada; this.muestras.push(this.reloj); if (this.muestras.length > 1200) { this.muestras = this.muestras.filter((_, i) => i % 2); this.cada *= 2; } }
    this.calma = Math.max(0, this.calma - dt); this.tParry += dt; if (this.quieto !== this.paro) { this.paro = !this.paro; this.ev(this.paro ? 'reloj-para' : 'reloj-sigue', { jefe: !!this.jefe }); }
    this.tReino += dt; for (const s of this.socios) s.roce = s.caido && !this.caido && dist(s.j.centro, j.centro) < N.duo.caida.cerca ? Math.min(1, s.roce + dt / N.duo.caida.levanta) : 0;
    if (this.caido) this.tirado(dt); else if (this.conReloj) { this.reloj -= dt * this.gasto * (this.intemperie.si ? N.intemperie.reloj : 1); if (this.reloj <= 0) this.agotar('tiempo'); }
  }
  /** Al cambiar de fase o recién quebrado, el reloj no corre. En OMEN tampoco mientras el jefe está abierto: ahí no hay otra forma de respirar. */
  get quieto(): boolean { const J = this.jefe; return this.conReloj && !this.fin && (this.dorada > 0 || this.calma > 0 || (!!J && (J.muda > 0 || (!!this.pres && J.en.abierto > 0 && J.en.k !== 'dia')))); }
  /** Llegar al rango más alto detiene el sol un momento. */
  private dorar(dt: number): void {
    const D = N.dorada, m = this.jugador.mods.dorada; this.tDorada -= dt; if (this.dorada > 0) { this.dorada -= dt; if (this.dorada <= 0) { this.dorada = 0; this.tDorada = D.espera; this.ev('dorada-fin'); } return; }
    if (this.estilo.rango >= (m ? 3 : 4) && this.tDorada <= 0 && this.rivales.length) { this.dorada = D.dura * (1 + 0.7 * m); this.ev('dorada', { p: copia(this.jugador.pos) }); }
  }
  /** Lleva la marea a donde toca, sin saltos. Avisa cuando empieza a subir o a bajar. */
  private subir(dt: number): void { this.tMarea += dt * this.mareaRitmo; const q = N.marea.ritmo * Math.max(1, this.mareaRitmo) * dt, d = (this.mareaFija ?? mareaEn(this.tMarea)) - this.marea, va = Math.abs(d) < 1e-5 ? 0 : Math.sign(d); this.marea += lim(d, -q, q); if (va && va !== this.mareaVa) this.ev('marea', { sube: va > 0, n: this.marea, cerca: this.jugador.aguas.some((a) => a.caja.max.y - a.baja > 1) }); this.mareaVa = va; }
  /** Cuánto corre el reloj por segundo. En el infinito acelera con cada paso: por eso toda partida termina. */
  /** SIN FIN: cuánto aprieta el reloj. Volver a empezar lo afloja. */ get apura(): number { return this.paso - N.reimpresion.alivio * this.base; }
  get gasto(): number { return this.quieto || this.dorada > 0 ? 0 : this.dif.gasto * (this.torre?.sube ? N.asalto.trepa[this.o.dificultad ?? 1] * (this.dif.furia ? N.asalto.apura[Math.min(3, this.jefes)] : 1) : (this.final || (this.eco && this.castillo.tramos[this.tramo]?.id === 'cima')) && this.o.dificultad === 0 ? 0.6 : 1) * this.regla.gasto * (1 + this.jugador.mods.gasto) * (1 + N.vida.porHerida * this.heridas) * (this.infinito ? 1 + N.infinito.gasto * this.apura : 1); }
  private acabar(f: Fin): void { if (this.fin) return; cortar(this); this.fin = f; this.escala = 1; this.ev('fin', { f }); }
  /** Se acabó la vida o el tiempo: o vuelve el alba, o termina. */
  /** El final lo decide el anfitrión. */ cerrarAjeno(f: Fin): void { this.acabar(f); }
  private agotar(f: Fin): void {
    if (this.o.paseo) { this.reloj = Math.max(this.reloj, 60); this.jugador.vida = this.jugador.vidaMax; this.jugador.gracia = 1.5; this.ev('alba', { p: this.jugador.centro }); return; }
    const j = this.jugador; if (this.vueltas < j.mods.vidas) { this.vueltas++; j.vida = Math.max(j.vida, j.vidaMax * 0.6); this.reloj = Math.max(this.reloj, 35); this.heridas = this.herida = 0; j.gracia = 2; this.reventar(j.centro, 9, 120, 'alba'); this.ev('alba', { p: j.centro }); return; }
    if (this.socios.length) { if (this.caido) return; cortar(this); this.caido = true; this.tCaido = this.roce = 0; this.reloj = 0; j.lanzar(v3(0, Math.min(0, j.vel.y))); j.riel = null; j.barra = null; this.frenesi = this.dorada = 0; this.ev('rescoldo', { p: copia(j.centro) }); return; } // en grupo nadie termina solo: queda en el piso hasta que lo levanten
    if (this.eco) { this.reloj = Math.max(this.reloj, 0.01); return; }
    if (this.conReloj) this.reloj = 0; else j.vida = 0; this.acabar(f);
  }
  /** En el piso: vuelve cuando alguien se queda al lado un segundo y medio, o cuando los demás vacían la sala. Si caen todos, se termina. */
  private tirado(dt: number): void {
    const j = this.jugador, R = N.duo.caida; this.tCaido += dt; this.reloj = 0; j.riel = null; j.barra = null; this.roce = this.socios.some((s) => !s.caido && dist(s.j.centro, j.centro) < R.cerca) ? this.roce + dt / R.levanta : 0;
    if (this.roce >= 1) { this.levantar(); return; } if (!this.eco && this.tCaido > 1 && this.socios.every((s) => s.caido)) { this.caido = false; this.acabar('tiempo'); }
  }
  /** Cada vez vuelve con menos tiempo. */
  levantar(): void {
    if (!this.caido || this.fin) return; const j = this.jugador, l = N.duo.caida.da; this.caido = false; this.roce = 0; this.reloj = l[Math.min(this.tumbos++, l.length - 1)]; this.heridas = this.herida = 0; j.vida = Math.max(j.vida, j.vidaMax * 0.6); j.gracia = Math.max(j.gracia, 2); this.reventar(j.centro, 8, 90, 'alba'); this.ev('reaviva', { p: copia(j.centro), s: this.reloj });
  }
  /** En grupo nadie espera a que otro elija: toca una sola, al azar, y se pone sola. */
  private regalo(m: Motivo): void {
    if (m === 'reimpresion') return; const o = m === 'grabado' ? ofrecerGrabado(this) : this.mejoras.ofrecer(m === 'don' ? this.azRaro : this.az, m, !!this.eco), l = m === 'grabado' ? o.ops.filter((q) => q.costo <= this.planchas) : o.ops; if (!l.length) return;
    const q = l[this.azRaro.entero(l.length)]; if (m === 'grabado') this.planchas -= q.costo; this.tRegalo = N.duo.regalo; this.dar(q.id); this.ev('regalo', { id: q.id, motivo: m, r: mejora(q.id).r });
  }

  // ── Experiencia y mejoras ──
  /** Estilo que falta juntar para el próximo nivel: lo estiran la dificultad y la forja lenta. */
  get pide(): number { return paraNivel(this.nivel) * this.dif.forja * (this.jura.has('forja-lenta') ? N.juramento.forja : 1); }
  /** Mejoras que esperan turno. */ get pendientes(): number { return this.porOfrecer.length; } recortar(n: number): void { this.porOfrecer.length = Math.min(this.porOfrecer.length, n); } get arma(): number | undefined { return this.o.arma; }
  ganarXp(p: number): void { if (this.jefe) p *= 0.5; /* pegarle a un jefe no es la manera de juntar cartas */ this.xp += p; if (this.pres && !this.pres.hecha) this.pres.junta += p; while (this.xp >= this.pide) { this.xp -= this.pide; this.nivel++; if (!this.jura.has('herrumbre')) this.porOfrecer.push('nivel'); this.ev('nivel', { n: this.nivel }); } }
  ofrecer(m: Motivo): void { this.porOfrecer.push(m); }
  /** ¿Queda alguna mejora por elegir? */ get debe(): boolean { return this.porOfrecer.length > 0; }
  /** El brasero: quedarse en el piso quema; deslizarse, saltar, correr por la pared o un riel lo apaga. */
  private pisar(dt: number): void { const j = this.jugador, J = N.juramento; if (j.enSuelo && !j.slide && !j.surca && this.t > 4) this.brasero = this.brasero + dt / J.brasero; else this.brasero = Math.max(0, Math.min(1, this.brasero) - dt * 2.2); if (this.brasero >= 1 + J.cada / J.brasero) { this.brasero = 1; this.herir(J.quema, null, 'brasero'); this.ev('quema', { p: copia(j.pos) }); } }
  /** Toma la opción i de la oferta abierta; -1 la deja pasar (solo en un altar). Devuelve si se pudo. */
  elegir(i: number): boolean {
    const o = this.oferta; if (!o) return false; if (i < 0) { if (o.motivo !== 'altar' && o.motivo !== 'grabado' && o.motivo !== 'reimpresion') return false; this.oferta = null; this.soltar(); return true; }
    const op = o.ops[i]; if (op && o.motivo === 'grabado') { if (op.costo > this.planchas) return false; this.planchas -= op.costo; this.oferta = null; this.dar(op.id); this.soltar(); return true; } if (op && o.motivo === 'reimpresion') { this.oferta = null; reimprimir(this, op.id); this.soltar(); return true; } if (!op || (op.costo && this.reloj < op.costo + 5)) return false; this.reloj -= op.costo; this.oferta = null; this.dar(op.id); this.soltar(); return true;
  }
  dar(id: string): void { const j = this.jugador, antes = j.vidaMax; this.mejoras.sumar(id); j.mods = this.mejoras.mods(); j.vida = lim(j.vida + Math.max(0, j.vidaMax - antes), 1, j.vidaMax); j.aguante = j.cargas; this.ev('mejora', { id, n: this.mejoras.n(id) }); this.regalar(id); }
  /** Los regalos que se cobran en el acto. */
  private regalar(id: string): void {
    if (id === 'adelanto' || id === 'letra-chica') { const a = this.reloj; this.reloj = Math.max(20, Math.min(N.reloj.max, this.reloj + (id === 'adelanto' ? 45 : -30))); this.ev('tiempo', { s: this.reloj - a, de: 'don' }); }
    if (id === 'repetir' || id === 'letra-chica') { const r = id === 'repetir' ? 0 : 2, l = this.azRaro.baraja(MEJORAS.filter((x) => x.r === r && !x.contra && !x.candado && (!x.clase || x.clase === this.clase.id) && this.mejoras.sirve(x) && !this.mejoras.n(x.id))); for (const x of l.slice(0, r ? 1 : 2)) this.dar(x.id); }
  }
  private soltar(): void { const j = this.jugador; for (const b of BOTONES) j.pulso[b] = false; this.patada.olvidar(); j.gracia = Math.max(j.gracia, 0.5); }
  /** Lo que las mejoras hacen con el movimiento: caer fuerte y cruzar enemigos con el impulso. */
  private alMoverse(): void {
    const b = this.jugador.barra; if (b && b.t === 0) b.r.toca = { t: this.t, s: b.s, v: b.brio * Math.sign(b.w) }; const q = this.jugador.riel; if (q) { this.rielado = q.m; q.r.vibra = { s: q.s, v: q.v * q.dir, t: this.t }; } else if (this.rielado) { if (this.jugador.mods.descarrile && this.rielado > 4) this.reventar(this.jugador.centro, 5, 42 * this.jugador.mods.descarrile, 'descarrile'); if (this.rielado > 6) this.estilo.sumar(this, 'riel', 12 + Math.min(90, this.rielado * 1.6)); this.rielado = 0; }
    const j = this.jugador, M = N.mejora, v = Math.min(28, j.choque); j.choque = 0; if (j.cayo > 0) { const h = j.cayo; j.cayo = 0; pisar(this, h); } if (j.mods.meteoro && v > 13) this.reventar(j.pos, 3 + v * 0.13, (M.meteoro * j.mods.meteoro * v) / 15, 'meteoro');
    if (!j.impulso) { if (this.cortados.size) this.cortados.clear(); return; } if (j.mods.estela) for (const en of this.enemigos) if (en.estado !== 'nace' && !this.cortados.has(en.id) && dist(en.centro, j.centro) < en.radio + 1.9) { this.cortados.add(en.id); this.golpear(en, M.estela * j.mods.estela, 'estela', j.impulso.dir); }
  }
  private arder(en: Enemigo, dt: number): void { en.arde -= dt; en.tArde -= dt; if (en.tArde <= 0 && en.vida > 0) { en.tArde = 0.5; this.golpear(en, en.ardeDano * 0.5, 'brasa', v3(0, 1, 0)); } }

  // ── Dónde está ──
  /** Lleva la partida a otro tramo sin contar como avance: las puertas selladas. */
  pasarA(i: number, seguro: { p: V3; yaw: number }): void { this.tramo = i; this.seguro = seguro; this.fuera = this.tSeguro = 0; this.cerca(); }
  /** De qué mundo es una sala. */
  /** Los segundos que trae una sala nueva: los de siempre y los de sus huecos. */ private paga(c: Castillo['tramos'][number]): number { return N.reloj.tramo + N.reloj.reto * Math.min(4, c.dato.retos?.length ?? 0); }
  mundoDe(i: number): LienzoId { return this.o.lienzo ?? (this.o.mundos ? lienzoDe(this.castillo, i) : 'alba'); }
  /** Y de cuál es lo que hay detrás de su salida `n`. En el infinito puede no haber brotado todavía. */
  mundoTras(i: number, n = 0): LienzoId { const k = this.castillo, p = k.tramos[i].paso + 1, l = k.pasos[p] ?? [], j = l[l.length > 1 ? n : 0]; return j !== undefined ? this.mundoDe(j) : this.o.lienzo ?? (this.o.mundos && this.infinito ? turno(k.semilla, p) : 'alba'); }
  /** Cruzar una puerta cambia de mundo: la regla rige desde que se pisa la sala. */
  private pintar(): void { const l = this.mundoDe(this.tramo), de = this.lienzo; if (l === de) return; this.lienzo = l; this.regla = REGLA[l]; this.presta.cambia(l, this.jugador.mods); this.tReino = 0; if (this.t > 0) this.ev('portal', { de, a: l, i: this.tramo, p: copia(this.jugador.centro) }); }
  cerca(): void { this.pintar(); entrarTorre(this, this.tramo); const p = this.castillo.tramos[this.tramo].paso; const l = this.castillo.tramos.filter((c) => Math.abs(c.paso - p) <= 1); this.cercanos = l.flatMap((c) => this.lev.porTramo[c.i]); this.jugador.aguas = this.cercanos.filter((q): q is Agua => q.t === 'agua'); moverPeligros(this.cercanos, this.t, 0, this.marea); const v = new Set(l.map((c) => c.i)); this.fijos = this.lev.rieles.filter((r) => v.has(r.tramo)); this.jugador.barras = this.lev.barras.filter((r) => v.has(r.tramo)); this.aMano(); }
  /** Hilos que tendió la Hilandera; son rieles como los otros. */ tejido: Riel[] = []; private fijos: Riel[] = [];
  /** Lo que el jugador puede pisar corriendo: los rieles de acá más los hilos. */
  aMano(): void { this.jugador.rieles = this.tejido.length ? this.fijos.concat(this.tejido) : this.fijos; }
  /** Si se está del otro lado del muro, desde cuándo, y en qué salas ya salieron a recibir. */ intemperie = { si: false, t: 0, cambia: 0, vistos: new Set<number>() };
  private ubicar(dt: number): void { asomarse(this, dt);
    const j = this.jugador, k = this.castillo, i = tramoEn(k, v3(j.pos.x, j.pos.y + 0.9, j.pos.z), this.tramo), q0 = this.director.encuentro, perdido = i < 0 || (q0?.cierre ? i !== q0.tramo : k.tramos[i].paso < this.paso - 1); this.fuera = perdido ? this.fuera + dt : 0; if (this.fuera > (i < 0 ? 3 : 2.5)) { this.caer(); return; } // fuera del camino no se queda nadie
    if (!perdido && i !== this.tramo) {
      const deRama = k.tramos[this.tramo].dato.premio; this.tramo = i; this.cerca(); const c = k.tramos[i], nuevo = !this.visitados.includes(i); if (nuevo) this.visitados.push(i);
      if (nuevo && c.id === 'nudo' && deRama) this.premiar(deRama);
      if (nuevo) { const r = this.lev.rutas[i].slice().sort((a, b) => dist(a[0].p, j.pos) - dist(b[0].p, j.pos))[0]; this.seguro = { p: copia(r[0].p), yaw: Math.atan2(r[1].p.x - r[0].p.x, r[1].p.z - r[0].p.z) }; }
      if (c.paso > this.paso) { if (k.tramos[k.pasos[this.paso][0]].region !== c.region) { this.sumarReloj(N.reloj.region); this.ev('region', { region: c.region }); } this.paso = c.paso; this.sumarReloj(this.paga(c), 'salida'); this.ev('tramo', { i, id: c.id }); if (this.infinito) this.crecer(); }
      if (this.pres && nuevo) entrarSala(this, i, this.seguro); if (!this.eco) this.director.entrar(this, i); if (!this.eco) this.enemigos = this.enemigos.filter((x) => k.tramos[x.tramo] && Math.abs(k.tramos[x.tramo].paso - c.paso) <= 1); if (c.id === 'cima' && this.conEnemigos && !this.final && !this.eco) this.final = finalNuevo(i);
    }
    this.tSeguro = j.enSuelo && j.pisado && !j.pisado.movil && j.pisado.mat !== 'fragil' && !j.slide && !perdido ? this.tSeguro + dt : 0;
    if (this.tSeguro > 0.2 && [0, 1, 2, 3].every((q) => this.mundo.rayo(v3(j.pos.x + Math.sin(q * 1.57) * 0.8, j.pos.y + 0.6, j.pos.z + Math.cos(q * 1.57) * 0.8), v3(0, -1, 0), 1.4))) { this.seguro = { p: copia(j.pos), yaw: j.yaw }; this.tSeguro = 0; }
    const c = k.tramos[this.tramo]; if (c.id === 'cima' && !this.final && !this.eco && !this.o.paseo) { const a = this.lev.adornos.find((x) => x.tramo === c.i && x.a.t === 'altar'); if (a && dist(a.a.p, j.pos) < 4.2) this.acabar('gano'); }
  }
  /** El compañero pisó una sala antes que este: el camino avanza para los dos. */
  avanzar(i: number): void {
    const c = this.castillo.tramos[i]; if (!c || c.paso <= this.paso) return; const antes = this.castillo.tramos[this.castillo.pasos[this.paso][0]].region; this.paso = c.paso; this.sumarReloj(this.paga(c) + (antes === c.region ? 0 : N.reloj.region), 'salida'); if (antes !== c.region) this.ev('region', { region: c.region }); this.director.entrar(this, i); if (c.dato.cierre) this.traerA(i); if (c.id === 'cima' && this.conEnemigos && !this.final) { this.final = finalNuevo(i); this.traerA(i); }
  }
  /** Lo lleva a la entrada de una sala que se cerró sin él. */
  traerA(i: number): void {
    const c = this.castillo.tramos[i], j = this.jugador; if (!c || this.tramo === i) return; if (c.paso > this.paso) this.sumarReloj(this.paga(c), 'salida'); cortar(this); const r = this.lev.rutas[i][0], a = r[0].p, b = r[1].p; this.tramo = i; if (!this.visitados.includes(i)) this.visitados.push(i); this.paso = Math.max(this.paso, c.paso); this.seguro = { p: v3(a.x + (b.x - a.x) * 0.3, a.y + 0.05, a.z + (b.z - a.z) * 0.3), yaw: Math.atan2(b.x - a.x, b.z - a.z) }; this.cerca(); this.rescate = null; j.pos = copia(this.seguro.p); j.vel = v3(); j.riel = null; j.barra = null; j.gracia = 1.2; this.fuera = 0; this.ev('aparece', { p: copia(j.pos) });
  }
  /** El infinito brota por delante y suelta lo que quedó muy abajo. */
  private crecer(): void {
    const k = this.castillo; while (k.pasos.length - this.paso < 7) { const l = brotar(k); for (const c of l) alzar(this.lev, c, this.mundoDe(c.i), k.semilla); this.ev('brota', { tramos: l.map((c) => c.i) }); }
    const fuera = podar(k, this.lev, this.paso - 4); if (!fuera.size) return; this.enemigos = this.enemigos.filter((e) => !fuera.has(e.tramo)); this.visitados = this.visitados.filter((i) => !fuera.has(i)); this.director.olvidar(fuera); this.cerca(); this.ev('poda', { tramos: [...fuera] });
  }
  /** Suelta de la memoria las salas anteriores a un paso: la del borde cierra su reja de atrás. */
  soltarAntes(paso: number): void { const fuera = podar(this.castillo, this.lev, paso); if (!fuera.size) return; this.enemigos = this.enemigos.filter((e) => !fuera.has(e.tramo)); this.visitados = this.visitados.filter((i) => !fuera.has(i)); this.director.olvidar(fuera); this.cerca(); this.ev('poda', { tramos: [...fuera] }); }
  /** El premio que prometía el icono de la rama. */
  private premiar(p: string): void { const j = this.jugador; if (p === 'tiempo') { const a = this.reloj; this.reloj = Math.min(this.jura.has('hoja-corta') ? N.juramento.hoja : N.reloj.max, a + 22); this.ev('tiempo', { s: this.reloj - a }); } else if (p === 'vida') { this.dar('temple'); this.sumarReloj(12); } else this.porOfrecer.push('rama'); this.ev('premio', { p, en: copia(j.pos) }); }
  /** Caídas seguidas en el mismo tramo sin avanzar de él. */ private tropiezo = { paso: -1, n: 0 };
  /** Tras varias caídas en el mismo lugar, el próximo punto firme del camino, para que nadie se quede a vivir en un hueco. */
  private adelantar(): void {
    const c = this.castillo.tramos[this.tramo], p = this.seguro.p, r = this.lev.rutas[c.i].slice().sort((a, b) => Math.min(...a.map((h) => dist(h.p, p))) - Math.min(...b.map((h) => dist(h.p, p))))[0]; let k = 0, m = Infinity; r.forEach((h, i) => { const d = dist(h.p, p); if (d < m) { m = d; k = i; } });
    for (let i = k + 1; i < r.length - 1; i++) { const q = r[i].p, h = this.mundo.rayo(v3(q.x, q.y + 1, q.z), v3(0, -1, 0), 1.8), s = r[i + 1].p; if (!h || h.s.movil || h.s.mat === 'fragil' || h.n.y < 0.9 || dist(q, p) < 5) continue; this.seguro = { p: copia(h.p), yaw: Math.atan2(s.x - q.x, s.z - q.z) }; return; }
  }
  /** La noche no se queda con nadie despierto: lo levanta del vacío y lo suelta en el último piso firme. No hay corte: se ve todo el camino. */
  private traer(dt: number): void { const q = this.rescate!, j = this.jugador; q.t += dt; const k = Math.min(1, q.t / q.dura), s = k * k * (3 - 2 * k), y = 1 - (1 - k) ** 2.4; j.tBuffer = 9; if (q.pista) { const x = s * (q.pista.length - 1), i = Math.min(q.pista.length - 2, Math.floor(x)), a = q.pista[i], b = q.pista[i + 1], f = x - i; j.pos = v3(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f); } else j.pos = v3(q.a.x + (q.b.x - q.a.x) * s, q.a.y + (q.b.y - q.a.y) * y + Math.sin(k * Math.PI) * 2.2, q.a.z + (q.b.z - q.a.z) * s); j.vel = v3(); j.gracia = Math.max(j.gracia, 0.3); j.enSuelo = false; this.fuera = 0; if (k < 1) return; j.pos = v3(q.b.x, q.b.y + 0.05, q.b.z); this.rescate = null; this.tCaida = 0; for (const b of BOTONES) j.pulso[b] = false; if (this.pres) rearmar(this); this.ev('caida-fin', { p: copia(j.pos) }); }
  /** Cayó al vacío: vuelve al último piso firme y paga. */
  caer(): void {
    if (this.tCaida < 0.3 || this.rescate) return; cortar(this); if (this.pres) { this.fuera = 0; despertar(this, 'vacio'); return; } this.tCaida = 0; const j = this.jugador, X = this.tropiezo; this.caidas++; if (X.paso === this.paso) X.n++; else this.tropiezo = { paso: this.paso, n: 1 }; const n = this.tropiezo.n; if (n > N.tropiezo.salta && !this.prueba) this.adelantar(); const b = aSalvo(this, copia(this.seguro.p)), a = copia(j.pos); j.lanzar(v3()); this.fuera = 0; this.tSeguro = 0; if (this.conReloj) this.reloj = Math.max(1, this.reloj - (n > N.tropiezo.gratis ? 0 : N.reloj.caida * this.dif.gasto)); this.ev('caida', { yaw: this.seguro.yaw, p: a, s: n > N.tropiezo.gratis ? 0 : N.reloj.caida }); if (n <= N.tropiezo.gratis) this.herir(N.vida.caida, null, 'vacio', true); j.gracia = 1; if (!this.fin) this.rescate = { t: 0, dura: lim(0.75 + dist(a, b) / 45, 0.9, 1.6), a, b }; const k = this.clase as any; if ('gancho' in k) k.gancho = null; if ('lance' in k) k.lance = null;
  }
  /** Cuánto vale el tiempo de la baja que se está cobrando. */ private riesgo = 1;
  /** Lo que se cobra en el momento aunque sea OMEN: solo lo usa la pelea con un jefe. */
  pagar(s: number, de: string): void { const q = this.pres; if (!q) { this.sumarReloj(s, de); return; } const a = q.paga; q.paga = true; this.sumarReloj(s, de); q.paga = a; }
  /** `de`: de dónde salió, para que se vea al lado del reloj. */
  sumarReloj(s: number, de = ''): void {
    if (this.comun && this.socios.length && !this.eco && s > 0) this.ev('reparte', { s, de }); if (this.caido) return; s *= this.riesgo;
    if (!this.conReloj || (this.pres && !this.pres.paga)) return; if (this.infinito) s /= 1 + N.infinito.vuelta * this.apura;
    const R = N.reloj, a = this.reloj, lleno = lim((a - R.holgado) / (R.max - R.holgado), 0, 1); const tope = this.jura.has('hoja-corta') ? N.juramento.hoja : R.max; this.reloj = Math.min(tope, a + s * this.jugador.mods.reloj * Math.max(R.tope, (1 - lleno) ** 2)); this.ev('tiempo', { s: this.reloj - a, de }); // cuanto más lleno, menos entra
  }
  private juntar(): void {
    const j = this.jugador, c = j.centro; for (const d of this.lev.discos) if (!d.tomado && Math.abs(d.p.x - c.x) < 2 && dist(d.p, c) < 1.9) { d.tomado = true; if (d.sol) this.pagar(N.jefe.luz.vale + 2 * j.mods.ladron, 'sol'); else if (d.t === 'carta') this.porOfrecer.push('rama'); else if (d.t === 'tiempo') this.sumarReloj(N.reloj.disco + 2 * j.mods.ladron); else this.curar(25); this.ev('disco-tomado', { id: d.id, t: d.t, p: d.p }); }
    if (!this.rivales.length) for (const a of this.lev.altares) if (!a.usado && dist(a.p, j.pos) < 2.1) { a.usado = true; this.porOfrecer.push('altar'); this.ev('altar', { p: a.p }); }
  }

  // ── Daño ──
  congelar(s: number): void { this.congelado = Math.max(this.congelado, s); }
  /** No hay vida aparte del reloj: curarse devuelve tiempo. */
  curar(v: number): void { const j = this.jugador; if (this.jura.has('ayuno')) return; v *= this.regla.cura; v *= 1 + 0.5 * j.mods.pleamar * this.marea; if (this.conReloj) { if (v < 900) this.sumarReloj(v * j.mods.cura * (this.infinito ? N.infinito.cura : N.vida.cura)); return; } j.vida = Math.min(j.vidaMax, j.vida + v * j.mods.cura); }
  /** Lo que duele un golpe acá: más arriba, más. */
  /** Lo que se endureció por los jefes ya vencidos. En SIN FIN de eso se ocupa la altura. */ get pendiente(): number { return this.infinito ? 1 : 1 + this.dif.cuesta * SUBE[Math.min(SUBE.length - 1, this.jefes)]; }
  get dureza(): number { return this.pendiente * this.regla.recibe * this.dif.dano * (this.infinito ? 0.8 + this.paso * 0.03 : { fragua: 0.62, viento: 0.85, temple: 1.3, filo: 1 }[this.castillo.tramos[this.tramo].region]); }
  get vidaEnemigo(): number { return this.pendiente * (1 + N.duo.vida * this.socios.length) * this.dif.vida * (this.pres ? N.presagio.vida : 1) * (this.infinito ? 0.85 + this.paso * 0.055 : 0.9 + this.paso * 0.027); }
  /** En SUSURRO la arena no se empieza a oscuras: siempre hay luz para aprender al jefe. */ get luzDeArena(): number { if (this.pres) return this.pres.jefe < 0 && !this.jura.has('hoja-corta') ? N.jefe.luz.piso : 0; /* una sola vez: despertar no la repone */ return (this.o.dificultad ?? 1) === 0 && !this.infinito && !this.pres && !this.jura.has('hoja-corta') ? 80 + 10 * (this.o.ayuda ?? 0) : 0; }
  get vidaJefe(): number { return this.pendiente * (1 + N.duo.jefe * this.socios.length) * ((this.o.dificultad ?? 1) === 0 ? 0.55 - 0.05 * (this.o.ayuda ?? 0) : 1) * this.dif.vida * (this.pres ? N.presagio.jefe : 1) * (this.infinito ? 0.45 + this.paso * 0.055 : 1); }
  /** Lo que aguanta HARDLINE. */ get vidaFinal(): number { return this.pendiente * (1 + N.duo.jefe * this.socios.length) * this.dif.vida * (this.pres ? N.presagio.jefe : 1) * ([0.2 - 0.02 * (this.o.ayuda ?? 0), 0.65][this.o.dificultad ?? 1] ?? 1.45); }
  herir(d: number, desde: V3 | null, causa: string, aunque = false): boolean {
    if (this.o.paseo && !this.practica) return false; // en el museo nada lastima; en el laboratorio, solo si se pide
    if (this.ajeno) { this.ajeno.avisos.push({ d, desde: desde && copia(desde), causa, aunque }); return true; }
    const j = this.jugador; if (this.fin || this.caido || (j.gracia > 0 && !aunque) || (aunque && j.gracia > 1)) return false; if (this.canto >= 1 && causa !== 'vacio') { this.canto = 0; j.gracia = Math.max(j.gracia, 0.7); this.ev('absorbe', { p: j.centro }); return true; }
    if (this.prueba?.fase === 'va' && this.prueba.k !== 'cadena') { this.prueba.golpe = true; j.gracia = Math.max(j.gracia, N.vida.gracia); return true; } // ahí un golpe cuesta la vela, no la vida
    if (this.pres) { this.congelar(N.peso.remate); this.estilo.golpe(); despertar(this, causa); return true; }
    if (causa !== 'vacio' && causa !== 'brasero') this.golpesSala++; d *= duele(this) * this.dureza * j.mods.fragil * (this.jefe && causa !== 'vacio' ? N.jefe.dano : 1); this.danoRecibido += d; j.gracia = Math.max(j.gracia, N.vida.gracia); this.estilo.golpe(); this.congelar(N.peso.herido); this.causa = causa; if (this.conReloj) { const s = d * (this.infinito ? N.infinito.golpe : N.vida.golpe) * (100 / j.vidaMax); this.reloj -= s; this.heridas = Math.min(N.vida.heridas, this.heridas + 1); this.herida = N.vida.sangra; this.ev('tiempo', { s: -s }); } else j.vida -= d; this.ev('herido', { d, desde, causa, s: this.conReloj ? d * (this.infinito ? N.infinito.golpe : N.vida.golpe) * (100 / j.vidaMax) : 0 });
    { const m = malDe(this, causa); if (m) aquejar(this, m); }
    if (desde && !this.clase.ocupa) { const u = unidad(resta(j.pos, desde)); j.vel = mas(j.vel, v3(u.x, 0.4, u.z), 4); } if (this.jura.has('cristal') && causa !== 'vacio') { this.agotar('murio'); return true; } if (j.vida <= 0 || (this.conReloj && this.reloj <= 0)) this.agotar(this.infinito ? 'tiempo' : 'murio'); return true;
  }
  /** Daño final de un golpe del jugador, con todo lo que sumen sus mejoras. */
  private potencia(en: Enemigo, dano: number, tipo: string): number {
    dano *= 1 + N.mejora.nivel * (this.nivel - 1); // cada nivel templa el arma un poco, haya o no mejora para elegir
    if (tipo === 'peligro') return en.jefe ? Math.min(dano, 90) : dano; const j = this.jugador, q = j.mods; let k = frena(this) * empujar(this, en, tipo) * this.regla.pega * (this.dorada > 0 ? N.dorada.dano : 1) * q.dano * (1 + 0.25 * q.pleamar * this.marea) * (1 + N.flujo.dano * this.estilo.flujo); if (j.riel) k *= 1 + q.chispero; if (!j.enSuelo) k *= 1 + q.altura; if (q.vertigo) k *= 1 + q.vertigo * lim((largo(j.vel) - 8) / 20, 0, 1); if (en.vida < en.vidaMax * 0.35) k *= 1 + q.verdugo; if (en.hilado > 0 && tipo !== 'tajo') k *= N.devana.cubre; if (en.abierto > 0) k *= 1.6; if (en.quiebre > 0) k *= N.quiebre.dano + q.quiebre; else if (en.jefe && en.k !== 'dia' && en.abierto <= 0) k *= en.k === 'campana' ? N.campana.coraza : N.jefe.cerrado;
    if (q.apuesta && this.conReloj) k *= this.reloj < 30 ? 1.7 : this.reloj > 80 ? 0.8 : 1; if (q.hambre) k *= this.saciado ? 1 + 0.08 * q.hambre * Math.min(8, this.saciado) : 0.85; if (q.reliquia) k *= 0.85 + 0.05 * this.salas; if (q.coleccion) k *= 1 + 0.025 * this.mejoras.total; if (q.sonambulo && j.enSuelo) k *= 0.75; if (q.recien && this.tReino < 14) k *= 1 + 0.25 * q.recien; if (tipo.startsWith('p-')) k *= 1 + 0.4 * q.util;
    const cr = q.critico + this.regla.critico; if (cr && tipo !== 'brasa' && this.az.sig() < cr) { k *= N.mejora.critico; this.ev('critico', { p: en.centro }); } return dano * k;
  }
  golpear(en: Enemigo, dano: number, tipo: string, dir: V3, desde?: V3): 'muerto' | 'golpe' | 'escudo' {
    const J0 = this.jefe?.en === en ? this.jefe : null; if (J0 && J0.muda > 0 && en.vida > 0) { this.ev('escudo', { p: mas(en.centro, dir, -en.radio), id: en.id }); return 'escudo'; }
    if (!en.neutro && (tipo === 'corte' || tipo === 'remate')) this.mania.corte += 1; if (J0 && (tipo === 'corte' || tipo === 'remate' || tipo === 'patada' || tipo === 'embiste' || tipo === 'explosion' || tipo === 'escopeta' || tipo === 'fuelle') && dist(this.jugador.centro, en.centro) < en.radio + 5.5) J0.acoso += tipo === 'patada' ? 2 : 1;
    if (en.asoma) { if (tipo === 'devuelta') { if (this.eco) this.eco.golpe(en, dano, tipo, dir); else callar(this, en); } this.ev('escudo', { p: mas(en.centro, dir, -en.radio), id: en.id }); return 'escudo'; }
    if (en.marca && en.vida > 0 && !(dano >= 1e5 && (tipo === 'tajo' || tipo === 'peligro')) /* limpiar la sala no es un golpe */) { const l = lado(this), otra = espera(this, en, tipo, l); if (!otra && ajeno(this, en, tipo, l)) { if (tipo !== 'peligro') this.ev('escudo', { p: mas(en.centro, dir, -en.radio), id: en.id }); return 'escudo'; } if (otra && !this.eco) { en.espera.push(() => { this.golpear(en, dano, tipo, dir); }); return 'golpe'; } }
    if (en.vida <= 0) return 'muerto'; if (en.neutro) { if (this.eco) { if (en.golpeado > 0.2) { en.golpeado = 0; this.eco.golpe(en, 1, tipo, dir); if (en.k === 'tinaja') this.jugador.aguante = Math.min(this.jugador.cargas, this.jugador.aguante + N.tinaja.aguante); } return 'golpe'; } /* las cosas del castillo son una sola para los dos: decide el anfitrión */ this.paraTodos(() => { tocar(this, en, tipo); }); return en.vida > 0 ? 'golpe' : 'muerto'; } en.toco = this.t; const p = en.centro, q = this.jugador.mods; if (this.tapado(en)) { this.ev('escudo', { p: mas(p, dir, -3), id: en.id }); return 'escudo'; }
    const alma = tipo === 'peligro' || tipo === 'tajo' || tipo === 'brasa' || tipo === 'rayo'; if (!alma && tipo !== 'explosion' && desde && en.cubre(desde)) { this.ev('escudo', { p: mas(p, en.frente, 1), id: en.id }); return 'escudo'; }
    if (tipo === 'explosion' && desde && en.cubre(desde)) dano *= 0.4; dano = this.potencia(en, dano, tipo) * (tipo === 'patada' || tipo === 'ejecuta' ? 1 : N.deLejos[this.clase.id]) * (en.jefe && (tipo === 'tajo' || tipo === 'cierre') ? 0.7 : 1); if (this.eco) { this.eco.golpe(en, dano, tipo, dir); en.golpeado = 0; this.ev('golpe', { p, id: en.id, tipo, dir, d: dano }); this.estilo.sumar(this, `roce-${tipo}`, 6); return 'golpe'; } const antes = en.vida; en.vida -= dano; if (J0) { const f = N.jefe.fases[J0.fase]; if (f && en.vida < en.vidaMax * f) { en.vida = en.vidaMax * f - 1; dano = antes - en.vida; J0.muda = N.jefe.muda; } } /* un golpe enorme termina la fase, no la pelea */ en.golpeado = 0; if ((tipo === 'corte' || tipo === 'remate') && !this.jugador.enSuelo) this.jugador.vel.y = Math.max(this.jugador.vel.y, 2.4); /* cortar en el aire sostiene en el aire */ if (q.brasa && !alma) { en.arde = N.mejora.dura; en.ardeDano = N.mejora.brasa * q.brasa * q.dano; }
    if (en.vida > 0 && !en.rindio && !en.jefe && en.k !== 'nucleo' && en.k !== 'dia' && en.estado !== 'nace' && en.vida < en.vidaMax * N.patada.umbral) rendir(this, en);
    if (q.sinergia) cobrarGolpe(this, en, tipo, en.vida <= 0); if (en.vida > 0) { sacudir(en, tipo, dir); this.ev('golpe', { p, id: en.id, tipo, dir, d: dano }); this.estilo.sumar(this, `roce-${tipo}`, 6); this.tajar(en); return 'golpe'; }
    if (desarma(this, en, tipo)) return 'golpe'; this.morir(en, tipo, dir); return 'muerto';
  }
  /** Cada décima parte que pierde un jefe paga, y le paga a todo el grupo. */
  private tajar(en: Enemigo): void { this.paraTodos(() => { if (this.jefe?.en === en) { const J = this.jefe, n = Math.ceil((en.vida / en.vidaMax) * N.jefe.tajadas); if (n < J.tajadas) { J.tajadas = n; const q = this.pres; if (!q || n < q.tajada) { if (q) q.tajada = n; this.pagar(N.jefe.porTajada, 'jefe'); } } } }); }
  /** EVERDAY no siente nada mientras quede un núcleo. El invitado no lleva la cuenta del final: mira si hay núcleos. */
  private tapado(en: Enemigo): boolean { return en.k === 'dia' && (this.eco ? this.enemigos.some((x) => x.k === 'nucleo' && x.vida > 0) : this.final?.fase === 1); }
  /** Un golpe del compañero, que ya viene con sus mejoras sumadas. */
  golpeAjeno(en: Enemigo, d: number, tipo: string, dir: V3, quien = this.socio?.id ?? 1): void {
    const J = this.jefe?.en === en ? this.jefe : null; if (en.asoma) { if (tipo === 'devuelta') this.paraTodos(() => { callar(this, en); }); return; } if (en.vida <= 0 || (J && J.muda > 0) || this.tapado(en)) return; if (en.marca && ajeno(this, en, tipo, quien + 1)) { if (espera(this, en, tipo, quien + 1)) en.espera.push(() => { this.golpeAjeno(en, d, tipo, dir, quien); }); return; } if (en.neutro) { this.paraTodos(() => { tocar(this, en, tipo); }); return; } en.vida -= d; en.golpeado = 0; if (en.tocoDe !== quien && en.tocoDe) en.toco = Math.max(en.toco, en.tocoAmigo); /* dos invitados también son un dúo */ en.tocoDe = quien; en.tocoAmigo = this.t; if (J) { const f = N.jefe.fases[J.fase]; if (f && en.vida < en.vidaMax * f) { en.vida = en.vidaMax * f - 1; J.muda = N.jefe.muda; } }
    if (en.vida > 0) { sacudir(en, tipo, dir); this.ev('golpe', { p: en.centro, id: en.id, tipo, dir, d }); this.tajar(en); } else if (!desarma(this, en, tipo)) { this.ajenas++; const s = this.socios.find((x) => x.id === quien); if (s) s.bajas++; this.deOtro = true; try { this.morir(en, tipo, dir); } finally { this.deOtro = false; } }
  }
  /** Choque térmico: lo que venía al rojo toca el agua y queda frágil. */
  quebrar(en: Enemigo): void { if (en.estado === 'nace' || en.neutro) return; en.rojo = false; en.arde = 0; en.quiebre = en.jefe ? N.quiebre.jefe : N.quiebre.dura; if (!en.jefe) { en.aturdir(); this.estilo.sumar(this, 'quiebre', 30); } this.ev('quiebre', { p: en.centro, id: en.id, k: en.k }); if (this.jugador.mods.olla) this.reventar(en.centro, 5.5, 110, 'olla'); }
  /** La baja la cobra cada quien con su propio rango (`muere` en replica.ts); lo que pagan los jefes y los dúos es de todos. */
  private morir(en: Enemigo, tipo: string, dir: V3): void { this.paraTodos(() => { this.caer1(en, tipo, dir); }, 0); }
  private caer1(en: Enemigo, tipo: string, dir: V3): void {
    if (en.atados.length) { this.estilo.sumar(this, 'desata', 60); for (const o of this.enemigos) if (en.atados.includes(o.id) && o.vida > 0) { o.hilado = 0; o.aturdir(); } }
    const q = this.jugador.mods, M = N.mejora, v = VALOR[en.k] * (en.elite ? N.elite.xp : 1), p = en.centro; this.bajas++; aliviar(this, 1); if (en.elite === 4 && q.caceria) this.pagar(20, 'capo'); if (en.elite === 4) this.paraTodos(() => { derrocar(this, en); }); if (this.socio && !this.eco && this.t - en.toco < N.duo.junta && this.t - en.tocoAmigo < N.duo.junta) { this.duos++; this.paraTodos(() => { this.sumarReloj(N.duo.paga); }); this.ev('duo', { p, n: this.duos }); } this.saciado++; this.tSaciado = 5; if (tipo === 'ejecuta') this.cerrar(); if (this.prueba?.fase === 'va' && en.tramo === this.prueba.sala) eslabonar(this); { const [a, x] = N.reloj.pegado, [b, y] = N.reloj.lejos; const l = tipo === 'tajo' && this.cine ? 0 /* EDGEWISE lo cruzó de cerca: que caiga recién al guardar el sable no lo vuelve una baja de lejos */ : dist(this.jugador.centro, p) - en.radio; this.riesgo = x + (y - x) * lim((l - a) / (b - a), 0, 1); } this.estilo.limpia(); this.estilo.sumar(this, tipo, v); this.estilo.rematar(this, tipo); this.sumarReloj(N.reloj.muerte + N.reloj.porRango * this.estilo.rango + (en.elite ? N.elite.tiempo * (1 + 0.5 * q.ladron) : 0)); if (this.rareza === 'feliz') { this.paraTodos(() => { this.sumarReloj(N.evento.feliz, 'feliz'); }); this.ev('propina', { p }); } this.director.avisarMuerte(); this.curar(N.vida.baja + q.curaBaja); this.riesgo = 1; this.jugador.recargarAire(); this.ev('muerte', { p: copia(en.pos), id: en.id, k: en.k, tipo, dir, yaw: en.yaw, elite: en.elite });
    this.presta.baja(tipo === 'ejecuta' || en.elite === 4, q); this.manchar(en, tipo); if (en.k === 'tintero') gotear(this, en);
    if (q.frenesi) this.frenesi = 3; if (en.elite === 1) this.zona({ c: copia(en.pos), r: 3.2, alto: 1.4, aviso: 0.7, dura: 3, dano: 8, causa: 'fuego', cada: 0.6 });
    if (q.rayo && tipo !== 'rayo') for (const o of this.cercanosA(p, M.rayo, q.rayo + 2 * q.tormenta)) { if (q.tormenta) { o.arde = M.dura; o.ardeDano = M.brasa * Math.max(1, q.brasa) * q.dano; } this.ev('salta', { a: p, b: o.centro }); this.golpear(o, M.rayoDano, 'rayo', unidad(resta(o.centro, p))); }
    if (q.detona && en.arde > 0) this.reventar(p, M.detonaR, M.detona * q.detona, 'detona');
    if (en.k === 'dia') { this.jefe = null; this.calmar(en.tramo); this.acabar('gano'); } else if (this.jefe?.en === en) { const i = this.jefe.tramo; if (this.torre?.tramo === i) this.torre.fin = true; this.jefe = null; this.jefes++; this.mareaFija = null; this.mareaRitmo = this.mareaBase; this.calmar(i); this.porOfrecer.push(this.infinito && this.jefes % N.reimpresion.cada === 0 ? 'reimpresion' : 'jefe'); this.paraTodos(() => { this.sumarReloj(20 + 8 * q.ladron); this.curar(60); }); this.congelar(0.18); this.ev('jefe-muere', { p }); } else if (en.k === 'nucleo') { const L = N.jefe.luz, n = this.enemigos.filter((x) => x.k === 'nucleo' && x.vida > 0).length, w = this.pres; this.calma = L.calma; if (!w || n < w.tajada) { if (w) w.tajada = n; this.paraTodos(() => { this.pagar(L.vale * 1.5, 'jefe'); }); } }
  }
  /** Lo que deja una baja según el mundo. Una mancha no hace otra mancha. */
  private manchar(en: Enemigo, tipo: string): void {
    const b = this.regla.baja, L = N.lienzo, p = en.centro; if (!b || en.neutro || tipo === 'mancha') return; this.ev('mancha', { p: copia(p), k: b });
    if (b === 'sangre') this.curar(L.sangre); else for (const o of this.cercanosA(p, b === 'tinta' ? L.tintaR : L.pesteR, 6)) if (o.id !== en.id && !o.neutro) { if (b === 'peste') { o.arde = N.mejora.dura; o.ardeDano = Math.max(o.ardeDano, L.peste); } else this.golpear(o, L.tinta, 'mancha', unidad(resta(o.centro, p))); }
  }
  /** Apaga lo que quede en el aire de una pelea terminada. */
  amainar(tramo: number): void { this.calmar(tramo); }
  private calmar(tramo: number): void { this.zonas = []; this.ondas = []; this.bolas = this.bolas.filter((b) => b.de === 'jugador'); for (const o of this.enemigos) if (o.tramo === tramo && !o.jefe && !o.neutro && o.vida > 0) this.golpear(o, 1e6, 'tajo', v3(0, 1, 0)); }
  /** Los n enemigos más cercanos a un punto. */
  cercanosA(p: V3, r: number, n: number): Enemigo[] { return this.enemigos.filter((e) => e.vida > 0 && e.estado !== 'nace' && dist(e.centro, p) < r + e.radio).sort((a, b) => dist(a.pos, p) - dist(b.pos, p)).slice(0, n); }
  /** Golpe en área de una mejora: no toca al jugador. */
  reventar(p: V3, radio: number, dano: number, tipo: string): void { const r = radio * this.jugador.mods.radio; this.ev('revienta', { p: copia(p), r, tipo }); for (const en of this.cercanosA(p, r, 12)) this.golpear(en, dano, tipo, unidad(resta(en.centro, p))); }
  explotar(p: V3, radio: number, dano: number, semilla = true): void {
    const j = this.jugador, C = N.cohete, q = j.mods; this.ev('explosion', { p, r: radio }); let dio = false;
    for (const en of this.enemigos) { if (en.estado === 'nace') continue; const c = v3(en.pos.x, lim(p.y, en.pos.y, en.pos.y + en.alto), en.pos.z), l = dist(c, p); if (l > radio + en.radio || !this.mundo.libre(p, en.centro) && l > 1.5) continue; const k = 1 - 0.55 * Math.max(0, l - en.radio) / radio, u = unidad(resta(en.centro, p)); if (this.golpear(en, dano * k, 'explosion', u, p) !== 'escudo' && !en.jefe) { if (en.k !== 'guardian' && en.k !== 'nucleo' && en.k !== 'dia' && !en.neutro && en.vida > 0 && k > 0.6) despedir(en, v3(en.vel.x + u.x * 13 * k, 6.5 * k + Math.max(0, u.y) * 5, en.vel.z + u.z * 13 * k), 3); else if (en.k !== 'gong' && en.k !== 'gato') en.vel = mas(en.vel, v3(u.x, 0.6, u.z), en.k === 'guardian' ? 3 : 9 * k); } dio = true; }
    for (const b of this.bolas) if (b.de === 'enemigo' && dist(b.pos, p) < radio) b.t = 99;
    if (q.racimo && semilla) for (let i = 0; i < 2 + q.racimo; i++) { const a = this.az.sig() * 6.283, o = v3(p.x + Math.sin(a) * radio * 0.8, p.y + 0.3, p.z + Math.cos(a) * radio * 0.8); this.luego.push({ t: 0.16 + i * 0.08, f: () => { const b = q.avispero ? this.cercanosA(p, 13, 6).filter((x) => !x.neutro) : [], c = b.length ? b[i % b.length].centro : o; if (b.length) this.ev('salta', { a: p, b: c }); this.explotar(c, radio * 0.6, dano * (q.avispero ? 0.5 : 0.32), false); } }); }
    const d = resta(j.centro, p), l = largo(d); if (semilla && l < radio + 0.7) { const k = 1 - 0.5 * (l / (radio + 0.7)), u = unidad(v3(d.x, d.y + 0.35, d.z)), E = C.empuje * (1 + q.empuje); j.lanzar(v3(j.vel.x + u.x * E * C.empujeH * k, Math.max(0, j.vel.y) * 0.6 + Math.max(u.y, 0.15) * E * k, j.vel.z + u.z * E * C.empujeH * k)); j.recargarAire(); if (q.colchon) j.aguante = Math.min(j.cargas, j.aguante + 0.5); else if (!this.conReloj) { if (j.vida > C.propio) j.vida -= C.propio * k; } else if (this.reloj > 15) this.reloj -= C.propio * k * 0.3; this.ev('cohete-salto', { p }); } if (dio) this.congelar(N.peso.golpe * 0.6);
  }
  /** Jugar bien cierra las heridas: rematar a uno rendido o un desvío justo. */
  cerrar(n: number = N.vida.heridas): void { if (!this.heridas) return; this.heridas = Math.max(0, this.heridas - n); if (!this.heridas) this.herida = 0; this.ev('cierra', { p: copia(this.jugador.centro) }); }
  parry(perfecto: boolean, p: V3): void { this.parrys++; this.cerrar(perfecto ? undefined : 1); if (perfecto) this.estilo.carga = Math.min(1, this.estilo.carga + N.desvio.carga); const rinde = !this.jefe || this.tParry > N.reloj.olvida ? 1 : N.reloj.cansa ** (this.tanda + 1); if (perfecto) { this.tanda = this.tParry > N.reloj.olvida ? 0 : this.tanda + 1; this.tParry = 0; } this.curar((perfecto ? N.desvio.cura : N.desvio.cura * 0.4) * (this.conReloj ? rinde : 1)); this.estilo.sumar(this, 'parry', perfecto ? 110 : 50); if (perfecto) { if (this.jefe) this.pagar(N.reloj.parry * rinde, 'parry'); else this.sumarReloj(N.reloj.parry * rinde, 'parry'); } this.congelar(perfecto ? N.peso.parry : N.peso.golpe); this.ev('parry', { perfecto, p }); }

  // ── Enemigos y proyectiles ──
  nacer(k: Clave, p: V3, tramo = this.tramo, elite: Elite = 0, vida = this.vidaEnemigo): Enemigo { if (!VOLADOR.has(k) && !NEUTRO.has(k) && k !== 'anguila' && this.lev.puestos[tramo]) p = dondeNace(this, tramo, p); const e = new Enemigo(++this.ids, k, p, tramo, vida, elite); if (NEUTRO.has(k)) { e.neutro = true; e.estado = 'sigue'; e.t = 99; this.enemigos.push(e); return e; } e.rojo = e.ardiente = elite === 1 || (this.castillo.tramos[tramo]?.region === 'temple' && !VOLADOR.has(k)); this.enemigos.push(e); if (this.entrando) { e.cae = this.entrando.alto(p); e.t = -this.entrando.t; this.entrando.t += N.acto.entra; e.saluda = this.pres ? N.acto.saludaP : N.acto.saluda; } this.ev('aparece', { id: e.id, p: copia(p), k, elite, cae: e.cae, t: -e.t }); return e; }
  /** Mientras el director arma una entrada: de qué altura caen y cuánto espera el que sigue. */ entrando: { t: number; alto: (p: V3) => number } | null = null;
  /** En la pelea con un jefe siempre vuelve a haber un caldero a mano. */
  private reponer(dt: number): void { if (!this.jefe) return; this.tCaldero += dt; if (this.tCaldero < N.caldero.cada) return; this.tCaldero = 0; if (this.enemigos.filter((e) => e.k === 'caldero').length < 2) sembrar(this, this.jefe.tramo, 1); }
  /** Al jefe se le caen pedazos de sol, lejos de quien juega y separados entre sí: hay que ir a buscarlos. */
  soltarSol(tramo: number, n: number = N.jefe.luz.pedazos): void {
    if (this.socio || !this.conReloj) return; const p = this.jugador.pos, l = (this.lev.puestos[tramo] ?? []).filter((q) => (q.k === 'suelo' || q.k === 'percha') && q.acto === undefined).map((q) => mas(q.p, v3(0, 1), 1.3)), van: V3[] = [];
    while (van.length < n && l.length) { l.sort((a, b) => Math.min(...[p, ...van].map((q) => dist(b, q))) - Math.min(...[p, ...van].map((q) => dist(a, q)))); van.push(l.shift()!); }
    for (const q of van) this.lev.discos.push({ t: 'tiempo', p: q, tramo, id: this.lev.ids++, tomado: false, sol: true }); this.ev('sol-suelta', { ps: van, tramo });
  }
  refuerzos(tramo: number, n: number): void { this.director.grupo(this, tramo, n); }
  zona(z: ZonaNueva): void { this.zonas.push({ ...z, id: ++this.ids, t: 0, dio: 0 }); this.ev('avisa', { p: z.c, r: z.r, causa: z.causa, aviso: z.aviso }); }
  disparar(b: Omit<Bola, 'id' | 't'>): void { this.bolas.push({ ...b, id: ++this.ids, t: 0 }); this.ev('bola', { p: b.pos, de: b.de }); }
  /** Cuántos pueden estar pegando cuerpo a cuerpo a la vez. */
  turnoDeCuerpo(): boolean { let n = 0; for (const e of this.enemigos) if (e.k === 'enjambre' && (e.estado === 'prepara' || e.estado === 'golpe')) n++; return n < N.enjambre.juntos; }
  /** Aire entre los cuerpos: no se amontonan entre ellos ni se suben a la cámara. */
  private separar(dt: number): void {
    const es = this.enemigos, j = this.jugador, D = N.director; for (let a = 0; a < es.length; a++) {
      const e = es[a]; if (e.estado === 'nace' || e.lanzado > 0) continue; if (!e.neutro) for (let b = a + 1; b < es.length; b++) { const o = es[b]; if (o.neutro || o.lanzado > 0) continue; const x = e.pos.x - o.pos.x, z = e.pos.z - o.pos.z, l = Math.hypot(x, z), s = e.radio + o.radio + D.codos - l; if (s <= 0 || Math.abs(e.pos.y - o.pos.y) > 2.2) continue; const q = Math.min(s, 4 * dt) * 0.5, ux = l > 0.01 ? x / l : 1, uz = l > 0.01 ? z / l : 0, m = e.radio + o.radio, ke = e.jefe ? 0 : (2 * o.radio) / m, ko = o.jefe ? 0 : (2 * e.radio) / m; e.pos.x += ux * q * ke; e.pos.z += uz * q * ke; o.pos.x -= ux * q * ko; o.pos.z -= uz * q * ko; }
      if (this.clase.ocupa || e.k === 'tinaja' || e.k === 'caldero' || e.k === 'ratero' || e.k === 'gato' || e.k === 'preso' || e.k === 'rezagado' || (e.k === 'gota' && e.estado === 'salta')) continue; const fijo = e.jefe || e.k === 'gong', x = e.pos.x - j.pos.x, z = e.pos.z - j.pos.z, l = Math.hypot(x, z), s = e.radio + j.radio + (e.jefe ? 0.6 : fijo ? 0 : D.aire) - l, y = e.pos.y - j.pos.y; if (s > 0 && y < j.alto + 1 && y > -e.alto - 0.6) { const q = Math.min(s, 9 * dt) * (fijo ? -1 : 1), ux = l > 0.05 ? x / l : Math.sin(j.yaw), uz = l > 0.05 ? z / l : Math.cos(j.yaw), c = fijo ? j.pos : e.pos; c.x += ux * q; c.z += uz * q; }
    }
  }
  /** Reparte los turnos para que no disparen todos a la vez. */
  turnoDeTiro(): boolean { if (this.turno > 0) return false; this.turno = 0.3; return true; }
  /** Otro lugar alto desde donde el tirador vea al jugador. */
  percha(e: Enemigo): V3 | null { const j = this.jugador; const l = this.lev.puestos[e.tramo].filter((p) => firme(p) && dist(p.p, e.pos) > 4 && dist(p.p, e.pos) < 28 && dist(p.p, j.pos) > 9 && this.mundo.libre(v3(p.p.x, p.p.y + 1.5, p.p.z), j.centro)); return l.sort((a, b) => b.p.y - a.p.y + (a.k === b.k ? 0 : a.k === 'percha' ? -6 : 6))[0]?.p ?? null; }
  /** El enemigo mejor apuntado y a la vista dentro de un cono. */
  objetivo(o: V3, dir: V3, alcance: number, cono: number): Enemigo | null { let m: Enemigo | null = null, a = cono; for (const e of this.enemigos) { if (e.estado === 'nace' || e.neutro) continue; const u = resta(e.centro, o), l = largo(u); if (l > alcance + e.radio) continue; const q = Math.acos(lim(punto(u, dir) / Math.max(l, 0.01), -1, 1)) - Math.atan2(e.radio, l); if (q < a && this.mundo.libre(o, e.centro)) { a = q; m = e; } } return m; }
  private moverBolas(paso: number): void {
    const j = this.jugador; for (const b of this.bolas) { const dt = b.de === 'enemigo' && this.presta.freno > 0 ? paso * 0.16 : paso;
      b.t += dt; const R = b.r ?? 1; encaminar(b, j.centro, dt); const s = largo(b.vel), u = por(b.vel, 1 / s), h = this.mundo.rayo(b.pos, u, s * dt), hasta = mas(b.pos, u, h ? h.t : s * dt);
      if (b.de === 'enemigo') { if (aSegmento(j.centro, b.pos, hasta).d < 1.3 + 0.4 * R) { const mira = v3(Math.sin(j.yaw) * Math.cos(j.pitch), Math.sin(j.pitch), Math.cos(j.yaw) * Math.cos(j.pitch)), m = this.objetivo(j.ojo, mira, 60, 0.35); if (this.clase.desvia(this, b.pos) || this.patada.devuelve(this, b.pos)) { if (b.falsa) { b.t = 99; aquejar(this, 'pasmo'); aquejar(this, 'mancha', 2.5); this.ev('cebo', { p: copia(b.pos) }); continue; } b.de = 'jugador'; b.t = 0; b.sigue = b.gira = undefined; b.dano = N.desvio.dano; b.vel = por(m ? unidad(resta(m.centro, b.pos)) : mira, s * N.desvio.devuelve); this.ev('desvia', { p: copia(b.pos) }); continue; } if (aSegmento(j.centro, b.pos, hasta).d < 0.5 + 0.22 * R) { if (this.herir(b.dano, b.pos, 'bola') && b.mal) aquejar(this, b.mal); b.t = 99; } } else for (const en of this.enemigos) if (en.neutro && en.vida > 0 && aSegmento(en.centro, b.pos, hasta).d < en.radio + 0.3) { b.t = 99; this.golpear(en, 1, 'bola', u); break; } }
      else for (const en of this.enemigos) if (en.estado !== 'nace' && !(b.filo && en.golpeado < 0.09) && aSegmento(v3(en.pos.x, lim(b.pos.y, en.pos.y + 0.3, en.pos.y + en.alto - 0.3), en.pos.z), b.pos, hasta).d < en.radio + (b.filo ? 1.2 : 0.38 + 0.22 * R + (b.estalla ? 0.4 : 0))) { this.golpear(en, b.dano, b.filo ? 'onda-filo' : 'devuelta', u, b.pos); if (b.estalla) this.explotar(copia(b.pos), b.estalla.r, b.estalla.dano, false); if (!b.filo) { b.t = 99; break; } }
      b.pos = hasta; if (h) { if (b.estalla && b.t < 90) this.explotar(mas(h.p, h.n, 0.4), b.estalla.r, b.estalla.dano, false); b.t = 99; this.ev('choca', { p: h.p, n: h.n }); }
    } this.bolas = this.bolas.filter((b) => b.t < (b.filo ? 1.4 : 5));
  }
  /** Normal: el estilo. Infinito: estilo por altura, como manda el plan. */
  get puntaje(): number { return Math.round((this.infinito ? (this.estilo.total * Math.max(1, this.alturaMax)) / 100 : this.estilo.total * this.dif.premio) * premioDe([...this.jura])); }
  /** Cuánta gente salió de las jaulas. */ get libres(): number { return Object.values(this.gente).reduce((a, b) => a + b, 0); }
  resumen() {
    return { fin: this.fin, clase: this.clase.id, arma: this.o.arma ?? 0, dificultad: this.o.dificultad ?? 1, infinito: this.infinito, presagio: !!this.pres, despertares: this.pres?.total ?? 0, juramentos: [...this.jura], diario: this.o.diario, semilla: this.semilla, t: this.t, altura: this.alturaMax, paso: this.paso, pasos: this.castillo.pasos.length, bajas: this.bajas, puntaje: this.puntaje, rango: this.estilo.mejor, nivel: this.nivel, mejoras: [...this.mejoras.tiene], jefes: this.jefes, parrys: this.parrys, caidas: this.caidas, gente: { ...this.gente }, caidos: [...this.caidos], alzadas: this.alzadas, velMax: this.velMax, muestras: this.muestras, causa: this.causa };
  }
}
export type Resumen = ReturnType<Partida['resumen']>;
