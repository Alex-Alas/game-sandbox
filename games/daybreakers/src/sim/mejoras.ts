// Mejoras: cada nivel ofrece tres. Se acumulan y solo tocan números de `Mods`; quien los usa es el jugador, su clase o la partida.
import { APODO } from './apodos.ts';
import type { Azar } from './azar.ts';
import { PATEA, type ClaseId } from './clases.ts';
import { modsBase, type Mods } from './jugador.ts';

export type Rareza = 0 | 1 | 2 | 3; // común, rara, épica, obra maestra
export interface Mejora { id: string; r: Rareza; max: number; texto: string; clase?: ClaseId; /** Hay que ganársela: ver progreso. */ candado?: boolean; /** Un trato: lo que cuesta llevarla. */ contra?: string; /** Nombre propio. */ nombre: string; /** Solo las obras maestras: las dos mejoras que junta. */ de?: [string, string]; pon: (m: Mods, n: number) => void }
const m = (id: string, r: Rareza, max: number, texto: string, pon: Mejora['pon'], clase?: ClaseId, candado = false): Mejora => ({ id, nombre: APODO[id], r, max, texto, pon, clase, candado });
const trato = (id: string, max: number, texto: string, contra: string, pon: Mejora['pon']): Mejora => ({ id, nombre: APODO[id], r: 1, max, texto, contra, pon });

export const MEJORAS: Mejora[] = [
  // ── Comunes a todas las clases ──
  m('filo', 0, 6, '+15 % daño', (q, n) => { q.dano += 0.15 * n; }),
  m('pulso', 0, 5, '+12 % cadencia', (q, n) => { q.cadencia += 0.12 * n; }),
  m('zancada', 0, 5, '+8 % velocidad', (q, n) => { q.velocidad += 0.08 * n; }),
  m('resorte', 0, 4, '+10 % salto', (q, n) => { q.salto += 0.1 * n; }),
  m('pluma', 0, 3, '−12 % gravedad', (q, n) => { q.gravedad *= 0.88 ** n; }),
  m('temple', 0, 9, 'Los golpes te quitan menos tiempo', (q, n) => { q.vidaMax += 25 * n; }),
  m('sangria', 0, 4, 'Cada baja cura +3', (q, n) => { q.curaBaja += 3 * n; }),
  m('arena', 0, 4, '+15 % tiempo ganado', (q, n) => { q.reloj += 0.15 * n; }),
  m('floritura', 0, 4, '+20 % estilo y experiencia', (q, n) => { q.estilo += 0.2 * n; }),
  m('alcance', 0, 4, '+15 % alcance y radio', (q, n) => { q.radio += 0.15 * n; }),
  m('aliento', 0, 3, 'El aguante vuelve en el aire', (q, n) => { q.aguanteAire += 0.7 * n; }),
  m('patines', 0, 3, 'Deslizarse casi no frena', (q, n) => { q.slide += n; }),
  m('trepamuros', 0, 3, 'Más pared, más rápido', (q, n) => { q.pared += n; }),
  m('critico', 0, 5, '+9 % golpe crítico ×2,5', (q, n) => { q.critico += 0.09 * n; }),
  m('verdugo', 0, 4, '+30 % a los malheridos', (q, n) => { q.verdugo += 0.3 * n; }),
  m('carga', 1, 3, '+1 carga de impulso', (q, n) => { q.cargas += n; }),
  m('alas', 1, 2, '+1 salto en el aire', (q, n) => { q.saltosAereos += n; }),
  m('meteoro', 1, 3, 'Caer fuerte revienta el suelo', (q, n) => { q.meteoro += n; }),
  m('estela', 1, 3, 'El impulso corta lo que cruza', (q, n) => { q.estela += n; }),
  m('rayo', 1, 4, 'Cada baja salta a otro enemigo', (q, n) => { q.rayo += n; }),
  m('brasa', 1, 4, 'Tus golpes prenden fuego', (q, n) => { q.brasa += n; }),
  m('altura', 1, 4, '+20 % daño en el aire', (q, n) => { q.altura += 0.2 * n; }),
  m('vertigo', 1, 4, 'Más rápido, más daño', (q, n) => { q.vertigo += 0.3 * n; }),
  m('frenesi', 1, 3, 'Matar te acelera 3 s', (q, n) => { q.frenesi += 0.15 * n; }),
  m('escudo', 1, 3, 'Un golpe gratis cada tanto', (q, n) => { q.escudo += n; }),
  m('ladron', 1, 3, 'Élites, jefes y discos dan más tiempo', (q, n) => { q.ladron += n; }, undefined, true),
  m('detona', 2, 2, 'Lo que arde explota al morir', (q, n) => { q.detona += n; }),
  m('alba', 2, 1, 'Volvés una vez', (q, n) => { q.vidas += n; }),
  m('eclipse', 2, 1, '+80 % daño; los golpes duelen el doble', (q) => { q.dano += 0.8; q.vidaMax -= 45; }, undefined, true),
  // ── Patada y pisotón ──
  m('puntera', 0, 4, 'Patada: más fuerte y más lejos', (q, n) => { q.patada += n; }),
  m('alfarero', 0, 2, 'Tinajas: más tiempo y te curan', (q, n) => { q.alfarero += n; }),
  m('badajo', 1, 2, 'Gong: también golpea y suena más seguido', (q, n) => { q.badajo += n; }),
  m('suela', 0, 3, 'Pisotón: más ancho y más fuerte', (q, n) => { q.suela += n; }),
  m('bolos', 1, 3, 'Lo que estampás revienta alrededor', (q, n) => { q.bolos += n; }),
  // ── El útil que presta cada reino ──
  m('prestamo', 0, 3, 'El útil del reino se carga más con cada baja', (q, n) => { q.credito += 0.35 * n; }),
  m('mano-ajena', 0, 4, '+40 % daño con el útil del reino', (q, n) => { q.util += n; }),
  m('bolsillo', 1, 2, 'Guardás un uso más del útil del reino', (q, n) => { q.bolsillo += n; }),
  m('recien-llegado', 1, 3, '+25 % daño los primeros 14 s en cada reino', (q, n) => { q.recien += n; }),
  m('recuerdo', 2, 1, 'El útil también dispara el del reino anterior', (q) => { q.recuerdo = 1; }),
  // ── Rieles, agua y lo que pasa cuando se juntan ──
  m('engrase', 0, 3, 'Más velocidad en los rieles', (q, n) => { q.riel += n; }),
  m('aletas', 0, 3, 'El agua te lleva más rápido', (q, n) => { q.agua += n; }),
  m('chispero', 1, 3, '+30 % daño sobre un riel', (q, n) => { q.chispero += 0.3 * n; }),
  m('descarrile', 1, 3, 'Saltar de un riel revienta alrededor', (q, n) => { q.descarrile += n; }),
  m('temple-frio', 1, 3, 'Lo quebrado aguanta menos', (q, n) => { q.quiebre += 0.35 * n; }),
  m('olla', 2, 1, 'Lo que se quiebra estalla en vapor', (q, n) => { q.olla += n; }),
  m('pleamar', 2, 2, 'Con marea alta, más daño y curación', (q, n) => { q.pleamar += n; }),
  // ── Cazador ──
  m('cadena', 0, 3, 'Gancho más largo y fuerte', (q, n) => { q.gancho += 0.25 * n; }, 'cazador'),
  m('muneca', 0, 3, 'Ventana de desvío mayor', (q, n) => { q.desvio += 0.35 * n; }, 'cazador'),
  m('latigazo', 1, 3, 'Soltar el gancho golpea alrededor', (q, n) => { q.latigazo += n; }, 'cazador'),
  m('halcon', 1, 3, 'Embestida más fuerte y sin espera', (q, n) => { q.embiste += n; }, 'cazador'),
  m('espejo', 1, 3, 'El desvío perfecto dispara hojas', (q, n) => { q.espejo += n; }, 'cazador'),
  m('media-luna', 2, 2, 'El tercer corte vuela', (q, n) => { q.onda += n; }, 'cazador'),
  // ── Artillera ──
  m('polvora', 0, 3, 'El cohete te lanza más lejos', (q, n) => { q.empuje += 0.18 * n; }, 'artillera'),
  m('turbina', 0, 3, 'Planeo más largo y rápido', (q, n) => { q.planeo += 0.6 * n; }, 'artillera'),
  m('culata', 0, 3, 'Escopeta: más plomo y retroceso', (q, n) => { q.culata += n; }, 'artillera'),
  m('contrafuego', 1, 2, 'Parry con la escopeta: un tiro al rojo más', (q, n) => { q.contrafuego += n; }, 'artillera'),
  m('colchon', 1, 1, 'Tus cohetes no te hieren y recargan', (q, n) => { q.colchon += n; }, 'artillera'),
  m('guia', 1, 2, 'Los cohetes buscan', (q, n) => { q.guia += n; }, 'artillera'),
  m('racimo', 2, 2, 'Cada explosión siembra otras', (q, n) => { q.racimo += n; }, 'artillera'),
  // ── Péndulo ──
  m('dentado', 0, 3, 'Rueda más ancha', (q, n) => { q.disco += 0.3 * n; }, 'pendulo'),
  m('nudillo', 1, 3, 'La rueda rebota de enemigo en enemigo', (q, n) => { q.rebotes += 2 * n; }, 'pendulo'),
  m('choque', 1, 3, 'Lanzarte revienta al llegar', (q, n) => { q.pinball += n; }, 'pendulo'),
  m('eslabon', 1, 3, 'Cada lance sin tocar suelo suma daño', (q, n) => { q.eslabon += 0.12 * n; }, 'pendulo'),
  m('remolino', 1, 2, 'La rueda quieta atrae y dura más', (q, n) => { q.remolino += n; }, 'pendulo'),
  m('orbita', 2, 3, 'Una hoja gira a tu alrededor', (q, n) => { q.orbita += n; }, 'pendulo'),
  // ── Veladora ──
  m('cera', 0, 3, 'Las velas duran más', (q, n) => { q.cera += n; }, 'veladora'),
  m('tiza', 0, 3, 'El círculo quema más hondo', (q, n) => { q.circulo += n; }, 'veladora'),
  m('despedida', 1, 3, 'El trueque revienta más fuerte', (q, n) => { q.trueque += n; }, 'veladora'),
  m('responso', 1, 3, 'En la vigilia cada vela pesa más', (q, n) => { q.responso += n; }, 'veladora'),
  m('nube', 2, 2, 'Una polilla más por vez', (q, n) => { q.nube += n; }, 'veladora'),
  // ── Hilandera ──
  m('ojal', 0, 3, 'Jalar las hebras pega más', (q, n) => { q.hebra += n; }, 'hilandera'),
  m('bobina', 0, 3, 'Hilos más largos y duraderos', (q, n) => { q.hilo += n; }, 'hilandera'),
  m('filigrana', 1, 3, 'Tus hilos cortan más hondo', (q, n) => { q.corte += n; }, 'hilandera'),
  m('honda', 1, 3, 'La honda corta y cose al pasar', (q, n) => { q.honda += n; }, 'hilandera'),
  m('nudo-ciego', 1, 3, 'Donde chocan los cosidos, revienta', (q, n) => { q.nudo += n; }, 'hilandera'),
  m('telar', 1, 2, 'Un hilo más tendido a la vez', (q, n) => { q.telar += n; }, 'hilandera'),
  m('puntada', 2, 2, 'La aguja salta y cose a otro', (q, n) => { q.puntada += n; }, 'hilandera'),
  // ── Tratos: dan mucho y cobran siempre. Uno de los tres lugares casi siempre es para ellos ──
  trato('vidrio', 2, '+40 % daño', 'Los golpes te quitan 30 % más', (q, n) => { q.dano += 0.4 * n; q.fragil *= 1.3 ** n; }),
  trato('plomo', 2, 'Los golpes te quitan 30 % menos', '−12 % velocidad y salto', (q, n) => { q.fragil *= 0.7 ** n; q.velocidad -= 0.12 * n; q.salto -= 0.08 * n; }),
  trato('usura', 2, '+50 % tiempo ganado', 'El reloj corre 20 % más rápido', (q, n) => { q.reloj += 0.5 * n; q.gasto += 0.2 * n; }),
  trato('apuesta', 1, '+70 % daño con menos de 30 s', '−20 % daño con más de 80 s', (q) => { q.apuesta = 1; }),
  trato('hambre', 2, 'Cada baja suma 8 % de daño por 5 s', '−15 % daño si dejás de matar', (q, n) => { q.hambre += n; }),
  trato('reliquia', 1, '+5 % daño por cada sala vencida', 'Empieza en −15 % daño', (q) => { q.reliquia = 1; }),
  trato('coleccion', 1, '+2,5 % daño por cada mejora que llevés', 'Los golpes te quitan 20 % más', (q) => { q.coleccion = 1; q.fragil *= 1.2; }),
  trato('mazo', 2, '+45 % daño', '−20 % cadencia', (q, n) => { q.dano += 0.45 * n; q.cadencia -= 0.2 * n; }),
  trato('aguijon', 2, '+35 % cadencia', '−18 % daño', (q, n) => { q.cadencia += 0.35 * n; q.dano -= 0.18 * n; }),
  trato('una-carga', 1, 'El impulso corta hondo lo que cruza', '−1 carga de impulso', (q) => { q.estela += 3; q.cargas -= 1; }),
  trato('sonambulo', 1, '−25 % gravedad y +1 salto en el aire', '−25 % daño con los pies en el piso', (q) => { q.gravedad *= 0.75; q.saltosAereos += 1; q.sonambulo = 1; }),
  trato('sin-devolver', 1, 'Llegás a cada reino con tres usos del útil', 'No se vuelve a cargar hasta la próxima puerta', (q) => { q.sinCarga = 1; }),
  trato('sanguijuela', 1, 'Cada baja cura +10', 'Las salas ya no dan tiempo', (q) => { q.curaBaja += 10; q.sinSala = 1; }),
];
/** Mejoras que solo tocan una habilidad: [0 secundaria o 1 especial, cuál]. Con otra puesta no harían nada, así que no salen. */
export const USA: Record<string, [0 | 1, number]> = { cadena: [1, 0], latigazo: [1, 0], culata: [0, 0], contrafuego: [0, 0], remolino: [1, 0], ojal: [1, 0], 'nudo-ciego': [1, 0] };
/** Mejoras que no hacen nada sin otra que las encienda. */
export const PIDE: Record<string, string> = { detona: 'brasa' };
/** Obras maestras: aparecen al tener las dos mejoras que juntan, y cambian la forma de jugar. */
const obra = (id: string, de: [string, string], texto: string, pon: (m: Mods) => void, clase?: ClaseId): Mejora => ({ id, r: 3, max: 1, texto, pon, clase, nombre: APODO[id], de });
export const OBRAS: Mejora[] = [
  obra('tormenta', ['rayo', 'brasa'], 'Cada baja salta a dos más y los prende', (q) => { q.tormenta = 1; }),
  obra('cometa', ['meteoro', 'suela'], 'Pisotón: doble daño, recarga el aguante y rebota más alto', (q) => { q.cometa = 1; }),
  obra('derrumbe', ['bolos', 'puntera'], 'Lo que estampás explota como un caldero', (q) => { q.derrumbe = 1; }),
  obra('mediodia', ['vertigo', 'frenesi'], 'La hora dorada llega con rango A y dura más', (q) => { q.dorada = 1; }),
  obra('guadana', ['media-luna', 'pulso'], 'Todos los cortes vuelan, no solo el tercero', (q) => { q.guadana = 1; }, 'cazador'),
  obra('avispero', ['racimo', 'guia'], 'Las explosiones que siembra cada cohete buscan enemigos', (q) => { q.avispero = 1; }, 'artillera'),
  obra('avalancha', ['bolos', 'culata'], 'Lo que estampás explota como un caldero', (q) => { q.derrumbe = 1; }, 'artillera'),
  obra('planetario', ['orbita', 'nudillo'], 'Dos hojas más, más lejos y con casi el doble de filo', (q) => { q.planetario = 1; }, 'pendulo'),
  obra('velorio', ['tiza', 'nube'], 'Dos polillas más y el círculo quema el doble', (q) => { q.nube += 2; q.circulo = q.circulo * 2 + 1; }, 'veladora'),
  obra('mortaja', ['puntada', 'nudo-ciego'], 'La aguja cose a dos más y el nudo revienta el doble', (q) => { q.puntada += 2; q.nudo *= 2; }, 'hilandera'),
];
/** Lo que alguien del pueblo deja en la puerta antes de subir. Se elige uno al empezar y manda sobre toda la subida; varios no tocan números sino la partida: ver `regalar`. */
const don = (id: string, texto: string, pon: Mejora['pon'] = () => {}, contra?: string): Mejora => ({ id, nombre: APODO[id], r: 2, max: 1, texto, contra, pon });
export const DONES: Mejora[] = [
  don('adelanto', '45 segundos más en el reloj', (q) => { q.reloj -= 0.1; }, 'Todo lo demás paga un 10 % menos'),
  don('repetir', 'Dos mejoras comunes, ya puestas'),
  don('letra-chica', 'Una mejora épica, ya puesta', undefined, 'Empezás con 30 segundos menos'),
  don('siete', 'La primera vez que se acabe el reloj, volvés a prenderlo', (q) => { q.vidas += 1; }),
  don('liviana', '+20 % velocidad y un salto más', (q) => { q.velocidad += 0.2; q.saltosAereos += 1; q.fragil *= 1.4; }, 'Los golpes duelen un 40 % más'),
  don('feria', 'Casi toda sala trae algo raro, y hay más visitas', (q) => { q.feria = 1; }),
  don('mecha', 'El doble de calderos', (q) => { q.mecha = 1; }),
  don('botas', 'La patada pega el doble', (q) => { q.patada += 4; q.dano -= 0.15; }, '−15 % daño del arma'),
  don('caceria', 'Más capos, y cada uno deja 20 segundos', (q) => { q.caceria = 1; }),
];
/** De a dos, las salas las arma el anfitrión: estos no le servirían de nada al invitado. */
export const DEL_CASTILLO: ReadonlySet<string> = new Set(['feria', 'mecha', 'caceria', 'siete', 'adelanto', 'letra-chica']);
const TODAS = [...MEJORAS, ...OBRAS, ...DONES];
export const MEJORA_IDS: ReadonlySet<string> = new Set(TODAS.map((x) => x.id));
export const mejora = (id: string): Mejora => TODAS.find((x) => x.id === id)!;
export type Motivo = 'nivel' | 'altar' | 'jefe' | 'rama' | 'sello' | 'don';
export interface Oferta { motivo: Motivo; ops: { id: string; costo: number }[] }
/** Segundos que pide el altar según la rareza. */
export const PRECIO: Record<Rareza, number> = { 0: 8, 1: 15, 2: 26, 3: 30 };
const PESO: Record<Motivo, [number, number, number]> = { nivel: [50, 38, 12], rama: [0, 82, 18], jefe: [0, 55, 45], altar: [45, 40, 15], sello: [0, 0, 100], don: [0, 0, 100] };

export class Mejoras {
  tiene = new Map<string, number>(); private clase: ClaseId; private abiertas: Set<string>; private kit: readonly number[]; private vedadas: ReadonlySet<string>;
  /** `vedadas`: las que un juramento deja sin efecto. */
  constructor(clase: ClaseId, abiertas: readonly string[] = [], kit: readonly number[] = [0, 0], vedadas: readonly string[] = []) { this.kit = kit; this.vedadas = new Set(vedadas); this.clase = clase; this.abiertas = new Set(abiertas); }
  n(id: string): number { return this.tiene.get(id) ?? 0; }
  get total(): number { let t = 0; for (const n of this.tiene.values()) t += n; return t; }
  sumar(id: string): void { this.tiene.set(id, this.n(id) + 1); }
  /** Las obras van al final: multiplican lo que ya hay. */ mods(): Mods { const q = modsBase(), l = [...this.tiene].map(([id, n]) => ({ x: mejora(id), n })).sort((a, b) => Number(a.x.r === 3) - Number(b.x.r === 3)); for (const { x, n } of l) x.pon(q, n); return q; }
  /** Las obras maestras que ya se pueden forjar. */
  get obras(): Mejora[] { return OBRAS.filter((o) => (!o.clase || o.clase === this.clase) && !this.n(o.id) && o.de!.every((id) => this.n(id) > 0)); }
  /** Si esta mejora le haría algo a quien juega ahora. */
  sirve(x: Mejora): boolean { const u = USA[x.id], p = PIDE[x.id]; return !this.vedadas.has(x.id) && (x.id !== 'puntera' || PATEA[this.clase]) && (!u || (this.kit[u[0]] ?? 0) === u[1]) && (!p || this.n(p) > 0); }
  /** Tres mejoras distintas que todavía entran. Las de tu clase salen el doble. */
  ofrecer(az: Azar, motivo: Motivo, invitado = false): Oferta {
    if (motivo === 'don') return { motivo, ops: az.baraja(DONES.filter((x) => !invitado || !DEL_CASTILLO.has(x.id))).slice(0, 3).map((x) => ({ id: x.id, costo: 0 })) };
    const pool = MEJORAS.filter((x) => !x.contra && this.sirve(x) && (!x.clase || x.clase === this.clase) && (!x.candado || this.abiertas.has(x.id)) && this.n(x.id) < x.max), ops: Oferta['ops'] = [], P = PESO[motivo];
    while (ops.length < 3 && pool.length) {
      const hay = ([0, 1, 2] as const).map((r) => (pool.some((x) => x.r === r) ? P[r] + 0.01 : 0)); let t = az.sig() * (hay[0] + hay[1] + hay[2]), r = 0; while (r < 2 && (t -= hay[r]) > 0) r++; while (!hay[r]) r = (r + 1) % 3;
      const l = pool.filter((x) => x.r === r).flatMap((x) => (x.clase ? [x, x] : [x])), e = az.de(l); pool.splice(pool.indexOf(e), 1); ops.push({ id: e.id, costo: motivo === 'altar' ? PRECIO[e.r] : 0 });
    }
    const tr = MEJORAS.filter((x) => x.contra && this.sirve(x) && this.n(x.id) < x.max); if (tr.length && ops.length === 3 && motivo !== 'sello' && az.sig() < (motivo === 'nivel' ? 0.7 : 0.45)) ops[2] = { id: az.de(tr).id, costo: motivo === 'altar' ? PRECIO[1] : 0 };
    const o = this.obras; if (o.length) ops[Math.min(1, ops.length)] = { id: az.de(o).id, costo: motivo === 'altar' ? PRECIO[3] : 0 }; // una obra lista siempre ocupa el centro
    return { motivo, ops };
  }
}
/** Estilo que pide cada nivel. */
export const paraNivel = (n: number): number => 240 + 330 * n + 32 * n * n;
