// El cuerpo del jugador: correr, slide, saltos, pared, trepar e impulso. Sin saber de clases ni de enemigos.
import { enAgua, type Agua } from './agua.ts';
import { colgado, respecto, type Barra } from './barras.ts';
import { cabe, despenetrar, llevarA, mover, segmentoSolido, type Contacto, type Mundo, type Solido } from './colision.ts';
import { N } from './numeros.ts';
import { cercaDe, enRiel, roza, type Riel } from './rieles.ts';
import { adelante, copia, derecha, difAng, distH, largo, largoH, lim, mas, por, punto, resta, unidadH, v3, type V3 } from './vec.ts';

/** Lo que manda el jugador en un paso. Los botones van sostenidos; la simulación detecta los pulsos. */
export interface Entrada { mx: number; mz: number; yaw: number; pitch: number; salto: boolean; slide: boolean; fuego: boolean; alt: boolean; especial: boolean; impulso: boolean; patada: boolean; final: boolean; /** Lo que presta el mundo. */ prestado: boolean }
export const BOTONES = ['salto', 'slide', 'fuego', 'alt', 'especial', 'impulso', 'patada', 'final', 'prestado'] as const;
export type Boton = (typeof BOTONES)[number];
export const quieto = (): Entrada => ({ mx: 0, mz: 0, yaw: 0, pitch: 0, salto: false, slide: false, fuego: false, alt: false, especial: false, impulso: false, patada: false, final: false, prestado: false });

/** Números que tocan las mejoras. El núcleo nunca lee mejoras: solo esto. Los que valen 1 multiplican; los que valen 0 suman o encienden algo. */
export const modsBase = () => ({
  /** Los tratos: cuánto más duelen los golpes, cuánto más corre el reloj, y lo que crece o se paga según cómo se juegue. */ fragil: 1, gasto: 0, apuesta: 0, hambre: 0, reliquia: 0, coleccion: 0, sonambulo: 0, sinSala: 0,
  velocidad: 1, salto: 1, dano: 1, cadencia: 1, cura: 1, radio: 1, reloj: 1, estilo: 1, gravedad: 1, saltosAereos: 1, cargas: 0, vidaMax: 0, curaBaja: 0, aguanteAire: 0, slide: 0, pared: 0,
  critico: 0, verdugo: 0, meteoro: 0, estela: 0, rayo: 0, brasa: 0, altura: 0, vertigo: 0, frenesi: 0, escudo: 0, ladron: 0, detona: 0, vidas: 0,
  gancho: 0, desvio: 0, latigazo: 0, embiste: 0, espejo: 0, onda: 0, empuje: 0, planeo: 0, culata: 0, contrafuego: 0, colchon: 0, guia: 0, racimo: 0, disco: 0, rebotes: 0, pinball: 0, eslabon: 0, remolino: 0, orbita: 0, hebra: 0, hilo: 0, corte: 0, nudo: 0, telar: 0, honda: 0, puntada: 0, nube: 0, cera: 0, circulo: 0, trueque: 0, responso: 0, bolsillo: 0, util: 0, credito: 0, recuerdo: 0, recien: 0, sinCarga: 0, riel: 0, agua: 0, chispero: 0, descarrile: 0, quiebre: 0, olla: 0, pleamar: 0, patada: 0, bolos: 0, suela: 0, alfarero: 0, badajo: 0, tormenta: 0, cometa: 0, derrumbe: 0, dorada: 0, feria: 0, mecha: 0, caceria: 0, guadana: 0, avispero: 0, planetario: 0,
  /** Las que juntan dos cosas del equipo (sinergias.ts). `sinergia` cuenta cuántas se llevan. */ sinergia: 0, soga: 0, contragolpe: 0, estocada: 0, sinSuelo: 0, filoEterno: 0, metralla: 0, sobrecarga: 0, recambio: 0, infierno: 0, cuerda: 0, campanada: 0, contrapeso: 0, medianoche: 0, red: 0, alfiler: 0, lanzadera: 0, tapiz: 0, procesion: 0, mechaDoble: 0, sonambula: 0, aquelarre: 0,
});
export type Mods = ReturnType<typeof modsBase>;

export type Suceso = (t: string, d?: Record<string, unknown>) => void;

export class Jugador {
  pos: V3; vel = v3(); yaw = 0; pitch = 0;
  radio = N.cuerpo.radio; alto = N.cuerpo.alto;
  vida = N.vida.max; gracia = 0; /** Cuánto pesa en esta sala. */ liviano = 1;
  enSuelo = false; nSuelo = v3(0, 1, 0); pisado: Solido | null = null;
  aguante = N.aguante.cargas; saltosAire = 0;
  slide = false; agachado = false;
  pared: { n: V3; s: Solido; t: number; lado: number; /** Rapidez que trae, y hace cuánto no toca piedra. */ v: number; sin: number } | null = null;
  /** Subiendo un borde: a qué altura queda, desde dónde, en cuánto tiempo, hacia dónde y con qué rapidez sale. `p` y `n`: el canto donde se apoya la mano. */
  trepa: { t: number; T: number; y0: number; y: number; vy: number; h: number; dir: V3; vel: number; p: V3; n: V3; falta: number } | null = null;
  /** La carrera de hace un instante: chocar contra el muro la borra, y es la que hay que devolver arriba. */ private brio = { v: v3(), t: 9 };
  impulso: { t: number; dir: V3; antes: number } | null = null;
  /** Sobre un riel: dónde va, para qué lado, a qué velocidad, cuánto lleva y el corrimiento que se borra al engancharse. */
  riel: { r: Riel; s: number; dir: 1 | -1; v: number; t: number; m: number; des: V3 } | null = null;
  /** Los rieles a mano; los pone la partida. */ rieles: Riel[] = []; private tRiel = 9; private ultimo: Riel | null = null;
  /** Colgado de una barra: en qué lugar del caño, ángulo y giro del vaivén, la carrera que guarda y el corrimiento que se borra al agarrarse. */
  barra: { r: Barra; s: number; a: number; w: number; t: number; brio: number; des: V3; choca: number } | null = null;
  /** Las barras a mano; las pone la partida. */ barras: Barra[] = []; private tBarra = 9; private soltada: Barra | null = null;
  /** Las aguas a mano (también las pone la partida), cuánto tapan los pies y si va deslizándose por encima. */
  aguas: Agua[] = []; hondo = 0; surca = false; private corria = false;
  mods = modsBase(); /** Prisa pasajera (frenesí). */ prisa = 1; /** Velocidad de la última caída contra el piso, para quien la quiera usar. */ choque = 0;
  /** Pisotón en curso: a qué altura empezó. */ pisoton: { y: number } | null = null; /** Metros del que acaba de terminar, y hace cuánto. */ cayo = 0; tPiso = 9; private altoPiso = 0; /** Lo que se viene juntando en un pisotón, o se acaba de juntar: la voladora lo toma y lo manda para otro lado. */ get caudal(): number { const P = N.pisoton, h = this.pisoton ? this.pisoton.y - this.pos.y : this.tPiso < P.guarda ? this.altoPiso : 0; return h > 0.4 ? Math.min(P.caudal, P.caudalBase + h * P.caudalMetro) : 0; }
  /** Pulsos sin consumir y estado anterior de cada botón. */
  pulso: Record<Boton, boolean> = { salto: false, slide: false, fuego: false, alt: false, especial: false, impulso: false, patada: false, final: false, prestado: false };
  private previo = { ...this.pulso };
  tBuffer = 9; tCoyote = 9; private tSlide = 9; private tPared = 9; private tImpulso = 9; tAire = 0;
  private ultimaPared: V3 | null = null; private repetidas = 0; /** Segundos de pared que quedan hasta volver a pisar. */ agarre = N.pared.agarre;
  empujado = false; deseo = v3(); topo = 0;

  constructor(pos: V3) { this.pos = copia(pos); }
  get vidaMax(): number { return N.vida.max + this.mods.vidaMax; }
  get cargas(): number { return N.aguante.cargas + this.mods.cargas; }
  get rapidez(): number { return largoH(this.vel); }
  get centro(): V3 { return v3(this.pos.x, this.pos.y + this.alto * 0.55, this.pos.z); }
  get ojo(): V3 { return v3(this.pos.x, this.pos.y + (this.alto < N.cuerpo.alto - 0.1 ? N.cuerpo.ojoSlide : N.cuerpo.ojo), this.pos.z); }

  /** Lee la entrada; se llama siempre, incluso con el tiempo congelado, para no perder pulsos. */
  leer(e: Entrada): void {
    for (const b of BOTONES) { if (e[b] && !this.previo[b]) this.pulso[b] = true; this.previo[b] = e[b]; }
    this.yaw = e.yaw; this.pitch = lim(e.pitch, -1.55, 1.55);
    if (this.pulso.salto) { this.tBuffer = 0; this.pulso.salto = false; }
  }
  /** Si el botón sigue apretado. */ sostiene(b: Boton): boolean { return this.previo[b]; }
  toma(b: Boton): boolean { const x = this.pulso[b]; this.pulso[b] = false; return x; }
  /** Tope de velocidad al correr. */
  get tope(): number { return N.suelo.velocidad * this.mods.velocidad * this.prisa * (this.hondo > 0.35 && this.enSuelo ? N.agua.vadea : 1); }
  get cadencia(): number { return this.mods.cadencia * this.prisa; }
  recargarAire(): void { this.saltosAire = 0; }

  /** Un paso de movimiento libre. `planeo` es el modificador de caída de la clase; null si no planea. */
  tick(m: Mundo, e: Entrada, dt: number, ev: Suceso, planeo: { caida: number; giro: number; empuje: number } | null = null): void {
    this.tBuffer += dt; this.tSlide += dt; this.tPared += dt; this.tImpulso += dt; this.tRiel += dt; this.tBarra += dt; this.tPiso += dt; if (this.barra || this.riel || this.trepa || this.impulso || this.pared || this.hondo > 0) this.pisoton = null; this.topo = Math.max(0, this.topo - dt);
    if (this.enSuelo || this.riel || this.barra || this.hondo > 0.3) this.agarre = N.pared.agarre * (1 + 0.4 * this.mods.pared); if (this.enSuelo || this.riel || this.barra) { this.tCoyote = 0; this.tAire = 0; } else { this.tCoyote += dt; this.tAire += dt; }
    this.aguante = Math.min(this.cargas, this.aguante + dt / (this.enSuelo || this.riel || this.barra ? N.aguante.recargaSuelo : N.aguante.recargaAire / (1 + this.mods.aguanteAire)));
    const f = adelante(this.yaw), r = derecha(this.yaw); let w = v3(f.x * e.mz + r.x * e.mx, 0, f.z * e.mz + r.z * e.mx); const lw = largoH(w); if (lw > 1) w = por(w, 1 / lw); this.deseo = w;

    { const b = this.brio, k = this.impulso ? Math.min(1, Math.max(N.impulso.salida, this.impulso.antes) / Math.max(0.1, this.rapidez)) : 1; b.t += dt; if (this.rapidez * k >= largoH(b.v) || b.t > N.trepar.memoria) this.brio = { v: v3(this.vel.x * k, 0, this.vel.z * k), t: 0 }; }
    if (this.trepa) { this.treparPaso(m, dt); return; }
    if (this.riel) { this.rielar(m, e, w, dt, ev); return; }
    if (this.barra) { this.balancear(m, w, dt, ev); if (this.barra) return; }
    if (this.toma('impulso') && this.aguante >= 1 && this.tImpulso > N.impulso.espera) this.iniciarImpulso(lw > 0.2 ? unidadH(w) : f, ev);
    if (this.impulso) { this.impulsoPaso(m, dt, ev); if (this.impulso || this.trepa) return; }

    if (this.mojar(m, e, w, dt, ev)) return;
    this.saltar(m, w, ev);
    this.altura(m, e.slide);
    const baja = this.toma('slide'); // en el aire y con altura, agacharse es caer de golpe; cerca del piso sigue preparando el deslizamiento
    if (baja && !planeo && !this.enSuelo && !this.pared && !this.pisoton && this.tAire > 0.12 && !m.rayo(v3(this.pos.x, this.pos.y + 0.1, this.pos.z), v3(0, -1, 0), N.pisoton.minimo)) { const h = m.rayo(this.pos, v3(0, -1, 0), N.pisoton.alcance); if (h && h.n.y > N.cuerpo.pisoMinY) { this.pisoton = { y: this.pos.y }; ev('pisa', { p: copia(this.pos) }); } }
    if (this.enSuelo) this.suelo(w, e.slide, dt, ev);
    else { if (this.pared) this.correrPared(m, w, dt, ev); else this.buscarPared(m, w, e.mz, ev); if (!this.pared) this.aire(w, dt, planeo); }
    this.avanzar(m, dt, ev); if (this.buscarRiel(e.slide, ev) || this.buscarBarra(m, e.slide, w, dt, ev)) return;
    if (!this.enSuelo && !this.pared && lw > 0.3) this.buscarBorde(m, w, ev);
  }

  private altura(m: Mundo, bajo: boolean): void {
    const quiere = bajo || this.slide ? N.cuerpo.altoSlide : N.cuerpo.alto;
    if (quiere > this.alto && !cabe(m, this.pos, this.radio - 0.03, N.cuerpo.alto)) { this.agachado = true; return; }
    this.alto = quiere; this.agachado = quiere < N.cuerpo.alto;
  }
  private saltar(m: Mundo, w: V3, ev: Suceso): void {
    if (this.tBuffer > N.salto.buffer) return;
    if (this.enSuelo || this.tCoyote < N.salto.coyote) {
      this.tBuffer = 9; this.tCoyote = 9; const s = Math.max(0, this.vel.y) * N.salto.conservaSubida;
      const bota = this.tPiso < N.pisoton.ventana ? Math.min(N.pisoton.rebote, this.altoPiso * 0.55) * (this.mods.cometa ? 1.4 : 1) : 0; this.vel.y = N.salto.fuerza * this.mods.salto + s + bota; this.tPiso = 9; this.enSuelo = false; this.slide = false; ev(bota > 1.5 ? 'bota' : 'salto', { p: copia(this.pos) }); return;
    }
    const c = this.pared ? { n: this.pared.n } : this.paredCerca(m, N.pared.alcanceSalto);
    if (c && (this.pared || this.tPared > 0.12)) {
      this.tBuffer = 9; const n = unidadH(c.n), f = adelante(this.yaw);
      this.repetidas = this.ultimaPared && punto(this.ultimaPared, n) > 0.9 && !this.pared ? this.repetidas + 1 : 0; this.ultimaPared = n;
      const k = Math.pow(N.pared.repetida, this.repetidas), tang = mas(v3(this.vel.x, 0, this.vel.z), n, -punto(v3(this.vel.x, 0, this.vel.z), n));
      const mira = punto(f, n) > -0.25 ? N.pared.mira : 0, dir = unidadH(v3(n.x * (1 - mira) + f.x * mira, 0, n.z * (1 - mira) + f.z * mira));
      let h = mas(tang, dir, N.pared.afuera); const sale = largoH(h), cabe_ = Math.max(N.pared.topeSalto, this.rapidez + N.pared.suma); if (sale > cabe_) h = por(h, cabe_ / sale); this.vel = v3(h.x, Math.max(this.vel.y * 0.3, 0) + N.pared.arriba * k * (this.agarre > 0 ? 1 : 0.7) * this.mods.salto, h.z);
      this.pared = null; this.tPared = 0; this.recargarAire(); ev('salto-pared', { p: copia(this.pos), n }); return;
    }
    if (this.saltosAire < this.mods.saltosAereos && this.aguante >= 1) {
      this.tBuffer = 9; this.aguante -= 1; this.saltosAire++;
      this.pisoton = null; this.vel.y = Math.max(this.vel.y * 0.35, 0) + N.salto.aereo * this.mods.salto;
      if (largoH(w) > 0.2) { // el salto en el aire permite cambiar de rumbo sin perder rapidez
        const v = this.rapidez, d = unidadH(w), a = Math.atan2(this.vel.x, this.vel.z), g = difAng(Math.atan2(d.x, d.z), a), n = a + g * N.salto.aereoGiro, s = Math.max(v, N.salto.aereoMinH * largoH(w));
        this.vel.x = Math.sin(n) * s; this.vel.z = Math.cos(n) * s;
      }
      ev('salto-aire', { p: copia(this.pos) });
    }
  }
  private suelo(w: V3, quiereSlide: boolean, dt: number, ev: Suceso): void {
    let h = v3(this.vel.x, 0, this.vel.z), s = largoH(h); const S = N.slide, n = this.nSuelo;
    if (!this.slide && quiereSlide && (s >= S.entrada || n.y < 0.985)) {
      this.slide = true; if (this.tSlide > S.espera && s < S.topeImpulso) { const k = Math.min(S.topeImpulso, s + S.impulso) + this.mods.slide * 1.2; h = por(s > 0.1 ? h : w, k / Math.max(s, 0.1)); s = largoH(h); this.tSlide = 0; } ev('slide', { p: copia(this.pos) });
    }
    if (this.slide) {
      this.tSlide = Math.min(this.tSlide, 0.2);
      const g = N.aire.gravedad * S.pendiente; h = v3(h.x + n.x * n.y * g * dt, 0, h.z + n.z * n.y * g * dt); s = largoH(h);
      const s2 = Math.max(0, s - (S.friccion * dt) / (1 + this.mods.slide * 0.8)); if (s > 0.01) h = por(h, s2 / s); s = s2;
      if (largoH(w) > 0.2 && s > 0.5) h = girarHacia(h, w, S.giro * dt);
      if (!quiereSlide || (s < S.minimo && n.y > 0.985)) { this.slide = false; this.tSlide = 0; }
    } else {
      const tope = this.agachado ? this.tope * 0.55 : this.tope, exceso = s > tope * 1.03, F = N.suelo;
      const cae = exceso ? (s - tope * 0.6) * F.friccionExceso * dt : Math.max(s, F.frenado) * F.friccion * dt, q = Math.max(0, s - cae);
      if (s > 0.001) h = por(h, q / s);
      const lw = largoH(w); if (lw > 0.01) {
        const d = unidadH(w), falta = tope * lw - punto(h, d); if (falta > 0) h = mas(h, d, Math.min(falta, F.aceleracion * tope * dt));
        const t = Math.max(q, tope * lw), l = largoH(h); if (l > t) h = por(h, t / l);
      }
    }
    this.vel = v3(h.x, -(n.x * h.x + n.z * h.z) / n.y, h.z);
  }
  private aire(w: V3, dt: number, planeo: { caida: number; giro: number; empuje: number } | null): void {
    const A = N.aire, lw = largoH(w); let h = v3(this.vel.x, 0, this.vel.z); const s = largoH(h);
    if (lw > 0.01) {
      const d = unidadH(w), va = punto(h, d), tope = this.tope;
      if (va < tope * lw) { h = mas(h, d, Math.min(A.acelBase * dt * lw, tope * lw - va)); const l = largoH(h), t = Math.max(s, tope); if (l > t) h = por(h, t / l); }
      const q = A.topeQuiebre - punto(h, d); if (q > 0) h = mas(h, d, Math.min(q, A.acelQuiebre * dt)); // el quiebre tipo Source: girar en perpendicular gana velocidad
      const giro = (planeo ? planeo.giro : A.giro) * Math.pow(Math.min(1, tope / Math.max(s, 0.1)), 0.35); h = girarHacia(h, d, giro * dt * lw);
      if (planeo && largoH(h) < tope * 1.6) h = mas(h, d, planeo.empuje * dt);
    }
    const va = largoH(h), cr = A.crucero * Math.max(1, this.mods.velocidad); if (va > cr) h = por(h, 1 - ((va - cr) / va) * Math.min(1, A.roce * dt)); // lo que sobra se lo come el aire
    let y = this.vel.y - A.gravedad * this.mods.gravedad * this.liviano * dt; if (planeo && y < -planeo.caida) y = Math.min(-planeo.caida, this.vel.y + 40 * dt);
    this.vel = v3(h.x, this.pisoton ? -N.pisoton.velocidad : Math.max(y, -A.caidaMax), h.z);
    const l = largo(this.vel); if (l > A.topeTotal) this.vel = por(this.vel, A.topeTotal / l);
  }

  // ── Rieles ──
  /** Caer cerca alcanza. No engancha a quien sube, a quien se aleja ni a quien va agachado: así nadie pierde el control sin querer. */
  private buscarRiel(bajo: boolean, ev: Suceso): boolean {
    const R = N.riel; if (bajo || this.enSuelo || this.vel.y > R.subeMax || this.tRiel < 0.12) return false; let m = Infinity, hay: { r: Riel; s: number; p: V3 } | null = null;
    for (const r of this.rieles) {
      if ((r === this.ultimo && this.tRiel < R.espera) || !roza(r, this.pos, R.alcance)) continue; const q = cercaDe(r, this.pos), d = distH(q.p, this.pos), y = this.pos.y - q.p.y;
      if (q.d < m && d < R.alcance && y < R.arriba && y > -R.abajo && (d < 0.6 || punto(resta(q.p, this.pos), v3(this.vel.x, 0, this.vel.z)) > -0.6)) { m = q.d; hay = { r, s: q.s, p: q.p }; }
    }
    return !!hay && this.montar(hay.r, hay.s, ev);
  }
  /** Se para en el riel. Mirar decide el sentido; de costado, decide el envión que traías. */
  montar(r: Riel, s: number, ev: Suceso): boolean {
    const R = N.riel, { p, t } = enRiel(r, s), f = punto(adelante(this.yaw), unidadH(t)), dir = (Math.abs(f) > 0.25 ? f : punto(this.vel, t)) < 0 ? -1 : 1; if (!r.cerrado && (dir > 0 ? r.largo - s : s) < 1.2) return false;
    this.riel = { r, s, dir, v: lim(Math.max(R.entra, this.rapidez, Math.abs(punto(this.vel, t))) + Math.min(4, Math.max(0, -this.vel.y) * 0.15), 0, R.tope), t: 0, m: 0, des: resta(this.pos, p) };
    this.enSuelo = this.slide = this.agachado = false; this.pared = null; this.impulso = null; this.barra = null; this.alto = N.cuerpo.alto; this.pulso.slide = false; this.tBuffer = 9; this.recargarAire(); this.repetidas = 0; this.ultimaPared = null; ev('riel', { p: copia(p), id: r.id, dir, v: this.riel.v }); return true;
  }
  private rielar(m: Mundo, e: Entrada, w: V3, dt: number, ev: Suceso): void {
    const R = N.riel, q = this.riel!, crucero = R.crucero * (1 + this.mods.riel * 0.15); q.t += dt; let { t } = enRiel(q.r, q.s); t = por(t, q.dir);
    q.v -= N.aire.gravedad * (t.y > 0 ? R.cuesta : R.pendiente) * t.y * dt; if (q.v < crucero) q.v += R.empuja * dt; else q.v -= (q.v - crucero) * R.roce * dt;
    if (e.mz < -0.3 && punto(w, t) < -0.4) { q.v -= (R.freno + R.empuja) * dt; if (q.v < R.minimo && q.r.k !== 'hilo') { q.dir = q.dir > 0 ? -1 : 1; q.v = R.minimo; t = por(t, -1); } } // atrás frena y después da vuelta; en un hilo propio, se queda parado
    q.v = lim(q.v, q.r.k === 'hilo' && e.mz < -0.3 ? 0 : R.minimo, R.tope * (1 + this.mods.riel * 0.15)); if (this.toma('impulso') && this.aguante >= 1) { this.aguante -= 1; q.v = Math.min(R.tope, q.v + R.impulso); this.gracia = Math.max(this.gracia, N.impulso.dura); ev('impulso', { p: copia(this.pos), dir: t }); }
    this.vel = por(t, q.v); if (this.tBuffer <= N.salto.buffer) { this.soltarRiel('salto', w, ev); this.avanzar(m, dt, ev); return; } if (this.toma('slide')) { this.soltarRiel('cae', w, ev); this.avanzar(m, dt, ev); return; }
    q.s += q.dir * q.v * dt; q.m += q.v * dt; if (q.r.cerrado) q.s = ((q.s % q.r.largo) + q.r.largo) % q.r.largo; else if (q.s <= 0 || q.s >= q.r.largo) { this.soltarRiel('fin', w, ev); this.avanzar(m, dt, ev); return; }
    q.des = por(q.des, Math.exp(-R.suave * dt)); const n = enRiel(q.r, q.s), va = mas(n.p, q.des, 1), c = { pos: copia(this.pos), vel: v3(), radio: this.radio, alto: this.alto }, cs: Contacto[] = []; llevarA(m, c, va, cs); this.pos = c.pos;
    if (largo(resta(c.pos, va)) > 0.32) { for (const k of cs) { const x = punto(this.vel, k.n); if (x < 0) this.vel = mas(this.vel, k.n, -x); } this.soltarRiel('choque', w, ev); }
  }
  /** Deja el riel con todo lo que llevaba: saltando, dejándose caer, por la punta o contra algo. */
  soltarRiel(como: 'salto' | 'cae' | 'fin' | 'choque', w: V3, ev: Suceso): void {
    const R = N.riel, q = this.riel!, t = unidadH(this.vel), v = this.vel; this.riel = null; this.ultimo = q.r; this.tRiel = 0; this.tAire = 0; this.tCoyote = como === 'fin' ? 0 : 9;
    if (como === 'salto') { this.tBuffer = 9; const l = mas(w, t, -punto(w, t)); this.vel = v3(v.x + t.x * R.empuje + l.x * R.lado, Math.max(0, v.y) * 0.85 + R.salto * this.mods.salto, v.z + t.z * R.empuje + l.z * R.lado); }
    else if (como === 'fin') this.vel = v3(v.x, Math.max(0, v.y) * 0.85 + R.fin, v.z); else if (como === 'cae') this.vel.y = Math.min(v.y, -1);
    ev('riel-fin', { p: copia(this.pos), id: q.r.id, m: q.m, v: q.v, como });
  }

  // ── Barras ──
  /** Se agarra sola si se pasa cerca y cruzándola: ni parado, ni agachado, ni corriendo a lo largo del caño. */
  private buscarBarra(m: Mundo, bajo: boolean, w: V3, dt: number, ev: Suceso): boolean {
    const B = N.barra; if (bajo || this.enSuelo || this.trepa || !this.barras.length || this.vel.y > B.sube) return false; const M = v3(this.pos.x, this.pos.y + B.mano, this.pos.z), v = largoH(this.vel);
    for (const r of this.barras) {
      if (r === this.soltada && this.tBarra < B.espera) continue; const q = respecto(r, M); if (Math.abs(q.s) > r.largo / 2 + B.puntas || q.y > B.abajo || q.y < -B.arriba) continue;
      const f = punto(this.vel, r.n), quiere = v > 2 ? f : punto(w, r.n), cerca = B.alcance + Math.abs(f) * dt; if (Math.abs(q.f) > cerca || (v > 2 && Math.abs(f) < v * B.oblicuo) || (q.f * quiere > 0 && Math.abs(q.f) > B.tarde)) continue;
      if (this.vel.y < 0 && m.rayo(v3(this.pos.x, this.pos.y + 0.1, this.pos.z), v3(0, -1, 0), B.piso)) return false; // ya está por pisar: no hacía falta
      const a = Math.asin(lim(q.f / B.brazo, -0.9, 0.9)), dir = Math.sign(quiere) || 1, brio = Math.max(B.minimo, largoH(this.brio.v), v + Math.min(3, Math.max(0, -this.vel.y) * 0.2)), s = lim(q.s, r.s0, r.s1), g = Math.min(B.gira, brio / B.brazo) * dir;
      this.barra = { r, s, a, w: g, t: 0, brio: Math.min(B.tope, brio), des: resta(this.pos, colgado(r, s, a, B.brazo, B.mano)), choca: 0 }; this.pared = null; this.impulso = null; this.slide = this.agachado = this.enSuelo = false; this.alto = N.cuerpo.alto; this.pulso.slide = false; this.tBuffer = 9; this.recargarAire(); this.repetidas = 0; this.ultimaPared = null; ev('barra', { p: mas(r.p, r.u, s), id: r.id, s, v: brio * dir }); return true;
    } return false;
  }
  private balancear(m: Mundo, w: V3, dt: number, ev: Suceso): void {
    const B = N.barra, q = this.barra!, r = q.r; q.t += dt; if (this.pulso.impulso && this.aguante >= 1 && this.tImpulso > N.impulso.espera) { this.soltarBarra('cae', w, ev); return; } // el dash sale desde acá, en este mismo paso
    if (this.tBuffer <= N.salto.buffer) { this.soltarBarra('salto', w, ev); this.avanzar(m, dt, ev); return; } if (this.toma('slide')) { this.soltarBarra('cae', w, ev); this.avanzar(m, dt, ev); return; }
    const fw = punto(w, r.n), pasa = Math.abs(q.a) - B.blando; q.w -= (B.gravedad / B.brazo) * Math.sin(q.a) * dt; if (pasa > 0) { q.w -= Math.sign(q.a) * pasa * B.duro * dt; if (q.w * q.a < 0) q.w *= Math.exp(-3 * dt); }
    if (Math.abs(fw) > 0.2 && pasa < 0 && (q.w * fw > 0 || Math.abs(q.w) < 0.6)) { q.w += (fw * B.bombea * dt) / B.brazo; if (q.brio < B.fuelle) q.brio += 3.5 * dt; } q.w = lim(q.w * Math.exp(-B.roce * dt), -B.gira, B.gira);
    q.a += q.w * dt; q.s = lim(q.s + punto(w, r.u) * B.lado * dt, r.s0, r.s1); q.des = por(q.des, Math.exp(-B.suave * dt));
    const va = mas(colgado(r, q.s, q.a, B.brazo, B.mano), q.des, 1), c = { pos: copia(this.pos), vel: v3(), radio: this.radio, alto: this.alto }; llevarA(m, c, va, []); const corre = largo(resta(c.pos, va)); this.pos = c.pos; this.vel = v3(r.n.x * Math.cos(q.a) * q.w * B.brazo, Math.sin(q.a) * q.w * B.brazo, r.n.z * Math.cos(q.a) * q.w * B.brazo);
    if (corre > 0.25) { q.w *= -0.35; q.a += q.w * dt * 2; q.choca += dt; if (q.choca > 0.35) this.soltarBarra('choque', w, ev); } else q.choca = Math.max(0, q.choca - dt);
  }
  /** Saltar suelta con la carrera guardada, hacia donde se empuja y por la tangente: más arriba en el arco, más alto y menos lejos. */
  soltarBarra(como: 'salto' | 'cae' | 'choque', w: V3, ev: Suceso): void {
    const B = N.barra, q = this.barra!, n = q.r.n; this.barra = null; this.soltada = q.r; this.tBarra = 0; this.tAire = 0; this.tCoyote = 9;
    if (como === 'salto') {
      this.tBuffer = 9; const f = largoH(w) > 0.2 ? w : adelante(this.yaw), fn = punto(f, n), va = Math.abs(fn) > 0.15 ? Math.sign(fn) : Math.sign(q.w) || 1, sigue = q.w * va > -0.6, h = unidadH(mas(por(n, va), f, 0.55)), v = sigue ? Math.max(Math.abs(q.w) * B.brazo, q.brio) : Math.max(B.minimo, q.brio * B.atras), a = sigue ? lim(q.a * va, 0.1, 1) : 0.25;
      const s = v * Math.cos(a * B.alza) + (sigue ? B.empuje : 0); this.vel = v3(h.x * s, Math.min(B.maxSube, v * Math.sin(a * B.alza) + B.salto) * this.mods.salto, h.z * s);
    } else if (como === 'choque') this.vel = v3(0, -1, 0);
    q.r.toca = { t: q.r.toca.t, s: q.s, v: q.w * B.brazo }; ev('barra-fin', { p: mas(q.r.p, q.r.u, q.s), id: q.r.id, s: q.s, v: largoH(this.vel), como, t: q.t });
  }

  // ── Agua ──
  /** Deslizarse por encima no frena; quedarse quieto es nadar, que es lento. Devuelve si el agua se hizo cargo del paso. */
  private mojar(m: Mundo, e: Entrada, w: V3, dt: number, ev: Suceso): boolean {
    const A = N.agua, a = enAgua(this.aguas, this.pos, A.roza), h = a ? a.y - this.pos.y : 0, v = this.rapidez; if (a && this.hondo <= 0 && h > 0) ev('salpica', { p: copia(this.pos), v: Math.max(-this.vel.y, v * 0.3) }); this.hondo = Math.max(0, h);
    if (a && e.slide && v > A.surca && this.vel.y < 2.2 && h < 1.7 && !this.pared) {
      let q = v3(this.vel.x, 0, this.vel.z); if (!this.surca) { this.surca = true; if (this.tSlide > N.slide.espera && v < A.topeImpulso) q = por(q, Math.min(A.topeImpulso, v + A.impulso + this.mods.agua * 1.5) / v); ev('surca', { p: copia(this.pos), v }); }
      this.tSlide = 0; this.slide = true; this.enSuelo = true; this.nSuelo = v3(0, 1, 0); this.pisado = null; this.recargarAire(); this.alto = N.cuerpo.altoSlide; this.agachado = true; this.corria = a.vel > 0;
      if (this.tBuffer <= N.salto.buffer) { this.surca = this.slide = this.enSuelo = false; this.tCoyote = 9; this.tBuffer = 9; this.vel = v3(q.x, N.salto.fuerza * this.mods.salto, q.z); ev('salto', { p: copia(this.pos) }); this.avanzar(m, dt, ev); return true; }
      if (largoH(w) > 0.2) q = girarHacia(q, w, A.giro * dt); q = por(q, 1 - (A.roce / (1 + this.mods.agua)) * dt); if (a.vel) { const f = a.vel * (1 + this.mods.agua * 0.12) - punto(q, a.dir); if (f > 0) q = mas(q, a.dir, Math.min(f, A.corriente * dt)); }
      this.vel = v3(q.x, lim((a.y - this.pos.y) * 14, -7, 9), q.z); const cs: Contacto[] = []; mover(m, this, dt, cs); if (cs.some((c) => Math.abs(c.n.y) < 0.5 && punto(c.n, q) < -2)) this.buscarBorde(m, unidadH(q), ev); return true;
    }
    if (this.surca) { this.surca = this.slide = this.enSuelo = false; this.tCoyote = 0; if (!a && this.corria && v > 8) { this.vel.y = Math.max(this.vel.y, A.lanza); ev('corriente-lanza', { p: copia(this.pos), v }); } }
    if (!a || (h < A.hondo && (this.enSuelo || h < 0.6 || this.vel.y > 1)) || this.vel.y > 5) return false;
    // nadar: flota con la cabeza afuera; agacharse bucea
    this.enSuelo = this.slide = false; this.pared = null; this.tAire = 0; this.recargarAire(); this.altura(m, false); if (this.tBuffer <= N.salto.buffer && h < 2) { this.tBuffer = 9; this.vel.y = A.salto * this.mods.salto; ev('salto', { p: copia(this.pos) }); this.avanzar(m, dt, ev); return true; }
    const n = A.nada * (1 + this.mods.agua * 0.25), k = Math.min(1, A.acel * dt), f = Math.max(0, 1 - A.freno * dt); let x = this.vel.x, z = this.vel.z; if (v < n + 0.5) { x += (w.x * n - x) * k; z += (w.z * n - z) * k; } else { x = x * f + w.x * n * (1 - f); z = z * f + w.z * n * (1 - f); }
    if (a.vel) { x += a.dir.x * A.empuja * dt; z += a.dir.z * A.empuja * dt; } const sube = e.slide ? -A.bucea : lim((h - A.flota) * 4, -3, e.salto ? 7 : 5); this.vel = v3(x, this.vel.y + (sube - this.vel.y) * Math.min(1, 7 * dt), z); mover(m, this, dt, []); if (largoH(w) > 0.3 && !e.slide) this.buscarBorde(m, w, ev); return true;
  }

  /** La pared vertical más cercana a menos de `alcance` de la piel. */
  paredCerca(m: Mundo, alcance: number): Contacto | null {
    const g = this.radio + alcance, p = this.pos, a = v3(p.x, p.y + 0.75, p.z), b = v3(p.x, p.y + Math.max(1.1, this.alto - this.radio), p.z);
    let mejor: Contacto | null = null;
    for (const s of m.cerca(v3(p.x - g, p.y + 0.4, p.z - g), v3(p.x + g, p.y + this.alto, p.z + g))) {
      if (s.mat === 'invisible' || s.mat === 'reja') continue;
      const c = segmentoSolido(a, b, s); if (c.d < g && Math.abs(c.n.y) < 0.28 && (!mejor || c.d < mejor.d)) mejor = c;
    }
    return mejor;
  }
  private buscarPared(m: Mundo, w: V3, mz: number, ev: Suceso): void {
    const P = N.pared; if (this.tPared < P.espera || this.tAire < 0.06 || largoH(w) < 0.3 || mz < 0.1 || this.vel.y > 11 || this.agarre < 0.2) return;
    const h = v3(this.vel.x, 0, this.vel.z), s = largoH(h); if (s < P.entradaMin) return;
    const c = this.paredCerca(m, P.alcance); if (!c) return;
    const n = unidadH(c.n), va = punto(h, n), f = adelante(this.yaw);
    if (va > 1.2 || punto(w, n) > 0.35 || Math.abs(punto(f, n)) > 0.86) return;
    if (m.rayo(v3(this.pos.x, this.pos.y + 0.1, this.pos.z), v3(0, -1, 0), P.altura + 0.1)) return;
    const t = mas(h, n, -va), lt = largoH(t); if (lt < 2) return;
    this.vel = v3((t.x / lt) * s, lim(this.vel.y, -1.2, P.subeMax), (t.z / lt) * s);
    this.pared = { n, s: c.s, t: 0, lado: Math.sign(punto(n, derecha(this.yaw))) || 1, v: s, sin: 0 }; this.recargarAire(); ev('pared', { p: copia(this.pos), n });
  }
  /** Corre pegado a la piedra. Rodea columnas y pilastras: si algo sobresale se abre lo justo para pasarlo, y un hueco corto no lo tira. */
  private correrPared(m: Mundo, w: V3, dt: number, ev: Suceso): void {
    const P = N.pared, q = this.pared!, c = this.paredCerca(m, P.alcance + 0.25), gira = c ? punto(unidadH(c.n), q.n) : 1; q.t += dt; q.sin = c ? 0 : q.sin + dt; if (c?.s.mat !== 'correr') this.agarre -= dt;
    const sigue = (c ? gira > -0.2 : q.sin < P.hueco) && this.agarre > 0 && (q.t < P.dura * (1 + this.mods.pared * 0.5) || c?.s.mat === 'correr') && largoH(w) > 0.2 && punto(w, q.n) < 0.85;
    if (!sigue) { this.pared = null; this.tPared = 0; ev('pared-fin'); return; }
    const h0 = v3(this.vel.x, 0, this.vel.z), base = unidadH(mas(h0, q.n, -punto(h0, q.n))), o = v3(this.pos.x, this.pos.y + 0.8, this.pos.z), tope = m.rayo(o, base, this.radio + 0.75);
    const vp = P.velocidad + this.mods.pared * 1.6; if (q.v < vp) q.v = Math.min(vp, q.v + P.aceleracion * dt); const y = Math.max(this.vel.y - N.aire.gravedad * P.gravedad * dt, -P.bajaMax);
    if (tope && Math.abs(tope.n.y) < 0.3 && punto(tope.n, base) < -0.45) { // una pilastra: ¿cuánto hay que separarse para librarla?
      for (let k = 0.2; k <= P.relieve; k += 0.15) { const p = mas(o, q.n, k); if (m.rayo(p, base, this.radio + 1)) continue; if (m.rayo(o, q.n, k + this.radio)) break; this.vel = v3(base.x * q.v * 0.55 + q.n.x * 10, y, base.z * q.v * 0.55 + q.n.z * 10); q.sin = 0; return; }
      if (punto(tope.n, q.n) > -0.2) q.n = unidadH(tope.n); // no hay por dónde: dobla por la cara nueva
    } else if (c) { q.n = unidadH(c.n); q.s = c.s; }
    q.lado = Math.sign(punto(q.n, derecha(this.yaw))) || 1; const t = unidadH(mas(base, q.n, -punto(base, q.n))), pega = c ? Math.min(6, 0.8 + Math.max(0, c.d - this.radio) * 14) : 2.5;
    this.vel = v3(t.x * q.v - q.n.x * pega, y, t.z * q.v - q.n.z * pega);
  }
  private iniciarImpulso(dir: V3, ev: Suceso): void {
    this.aguante -= 1; this.tImpulso = 0; this.impulso = { t: 0, dir, antes: this.rapidez }; this.pared = null; this.slide = false; this.gracia = Math.max(this.gracia, N.impulso.dura); ev('impulso', { p: copia(this.pos), dir });
  }
  private impulsoPaso(m: Mundo, dt: number, ev: Suceso): void {
    const q = this.impulso!, I = N.impulso; q.t += dt;
    if (q.t >= I.dura || this.tBuffer <= N.salto.buffer) { const s = Math.max(I.salida, q.antes); this.vel = v3(q.dir.x * s, Math.max(0, this.vel.y), q.dir.z * s); this.impulso = null; this.tCoyote = Math.min(this.tCoyote, this.enSuelo ? 0 : 9); return; }
    const s = Math.max(I.velocidad, q.antes + 6), n = this.nSuelo;
    this.vel = v3(q.dir.x * s, this.enSuelo ? -(n.x * q.dir.x + n.z * q.dir.z) * s / n.y : 0, q.dir.z * s); this.avanzar(m, dt, () => {}); if (!this.enSuelo) this.buscarBorde(m, q.dir, ev); if (this.trepa) { this.impulso = null; return; }
    const q2 = unidadH(this.vel); if (largoH(this.vel) > 1) q.dir = q2;
  }
  /** Si hay un borde a mano delante, engancharlo: nunca se muere por diez centímetros. Cuanto más rápido se viene, antes se empieza a subir, así los pies pasan el canto justo al llegar. */
  private buscarBorde(m: Mundo, w: V3, ev: Suceso): void {
    if (this.vel.y > N.trepar.subida * 1.4) return; const b = this.brio.v, d = unidadH(w), u = unidadH(b); // primero por donde se venía; si no, por donde se empuja
    if (!(largoH(b) > 3 && punto(u, d) > 0.6 && this.engancha(m, u, ev))) this.engancha(m, d, ev);
  }
  private engancha(m: Mundo, d: V3, ev: Suceso): boolean {
    const T = N.trepar, p = this.pos, va = Math.max(0, punto(this.vel, d)), trae = Math.max(0, punto(this.brio.v, d)), l = this.radio + Math.max(T.lejos, va * T.lento);
    const pega = m.rayo(v3(p.x, p.y + 0.9, p.z), d, l) ?? m.rayo(v3(p.x, p.y + 0.45, p.z), d, l);
    if (!pega || Math.abs(pega.n.y) > 0.4 || punto(pega.n, d) > -0.45 || pega.s.mat === 'invisible') return false;
    const a = v3(p.x + d.x * (pega.t + 0.28), p.y + T.altoMax + 0.4, p.z + d.z * (pega.t + 0.28)), techo = m.rayo(a, v3(0, -1, 0), T.altoMax + 0.35);
    if (!techo || techo.n.y < N.cuerpo.pisoMinY) return false;
    const sube = techo.p.y - p.y; if (sube < 0.1 || sube > T.altoMax) return false;
    const falta = Math.max(0, pega.t - this.radio), h = sube + 0.05, dura = lim(h / (T.subida + 0.45 * trae), T.rapido, T.lento), llega = falta / Math.max(va, 0.1);
    if (falta > Math.max(T.lejos, va * dura)) return false; // todavía no hace falta
    if (falta > 0.05 && llega < 0.4 && this.vel.y * llega - (N.aire.gravedad * llega * llega) / 2 > sube + 0.1) return false; // el salto ya lo libra solo
    if (!cabe(m, v3(a.x, techo.p.y + 0.05, a.z), this.radio - 0.05, N.cuerpo.altoSlide)) return false;
    this.trepa = { t: 0, T: dura, y0: p.y, y: techo.p.y, vy: lim(this.vel.y, -4, 10), h: va, dir: d, vel: Math.max(T.salida, trae * T.conserva), p: v3(pega.p.x, techo.p.y, pega.p.z), n: unidadH(pega.n), falta }; this.pared = null; this.slide = false; this.pisoton = null; ev('trepa', { p: copia(p), borde: copia(this.trepa.p), n: this.trepa.n, v: trae, alto: sube }); return true;
  }
  /** Una sola curva: arranca con la velocidad que traía, sube frenando y adelanta sin pararse. */
  private treparPaso(m: Mundo, dt: number): void {
    const q = this.trepa!, S = q.y + 0.05 - q.y0; q.t += dt; const k = Math.min(1, q.t / q.T), y = q.y0 + S * k * k * (3 - 2 * k) + q.vy * q.T * k * (1 - k) * (1 - k), libre = this.pos.y > q.y - 0.12, queda = Math.max(dt, q.T - q.t);
    const quiere = libre ? q.vel : Math.min(q.vel, Math.max(0.6, q.falta / queda)); q.h += (quiere - q.h) * Math.min(1, dt * (libre ? 45 : 60)); q.falta = Math.max(0, q.falta - q.h * dt);
    this.vel = v3(q.dir.x * q.h, (y - this.pos.y) / dt, q.dir.z * q.h); this.alto = N.cuerpo.altoSlide; this.agachado = true; mover(m, this, dt, []);
    const arriba = this.pos.y > q.y - 0.02; if (!(arriba && k >= 1) && q.t < q.T + 0.12) return;
    this.trepa = null; this.recargarAire(); this.repetidas = 0; this.ultimaPared = null; if (!arriba) { this.vel = v3(q.dir.x * 0.6, 0, q.dir.z * 0.6); return; }
    this.vel = v3(q.dir.x * q.vel, 0.3, q.dir.z * q.vel); this.tAire = 0; this.tCoyote = -N.trepar.yapa; if (this.tBuffer < q.t + N.salto.buffer) this.tBuffer = 0; // el salto que se pidió a media subida sale desde el canto, como si fuera piso
  }

  /** Mueve el cuerpo, sube escalones y decide si quedó en el suelo. */
  avanzar(m: Mundo, dt: number, ev: Suceso): void {
    const era = this.enSuelo, antes = copia(this.pos), va = copia(this.vel), cs: Contacto[] = [];
    mover(m, this, dt, cs);
    if (era && cs.some((c) => Math.abs(c.n.y) < 0.5 && punto(c.n, va) < -0.5)) {
      const q = { pos: v3(antes.x, antes.y + N.cuerpo.escalon, antes.z), vel: v3(va.x, 0, va.z), radio: this.radio, alto: this.alto };
      if (cabe(m, q.pos, this.radio, this.alto)) {
        mover(m, q, dt, []); const av = (a: V3): number => (a.x - antes.x) * va.x + (a.z - antes.z) * va.z;
        if (av(q.pos) > av(this.pos) + 1e-4) { const baja: Contacto[] = []; for (let i = 0; i < 6 && !baja.length; i++) { q.pos.y -= 0.1; despenetrar(m, q, baja, false); } if (baja.some((c) => c.n.y > N.cuerpo.pisoMinY)) { this.pos = q.pos; this.vel = v3(va.x, 0, va.z); } }
      }
    }
    let piso: Contacto | undefined = this.vel.y < 0.6 || era ? cs.find((c) => c.n.y > N.cuerpo.pisoMinY) : undefined; const q = { pos: copia(this.pos), vel: v3(), radio: this.radio, alto: this.alto };
    if (!this.empujado && (this.vel.y <= 0.6 || era)) for (let b = era ? N.cuerpo.pega + largoH(this.vel) * dt : 0.04; b > 0; b -= 0.1) {
      const d: Contacto[] = []; q.pos.y -= Math.min(b, 0.1); despenetrar(m, q, d, false); const k = d.find((c) => c.n.y > N.cuerpo.pisoMinY);
      if (k) { const vn = punto(this.vel, k.n); if (vn > (era && !(this.slide || this.rapidez > 13) ? 99 : era ? N.slide.lanza : 0.6)) piso = undefined; else { piso = k; this.pos = q.pos; } break; }
      if (d.length) break;
    }
    if (this.empujado) piso = undefined;
    if (piso) {
      if (!era) { this.choque = -va.y; if (this.pisoton) { this.cayo = this.altoPiso = Math.max(0.5, this.pisoton.y - this.pos.y); this.tPiso = 0; this.pisoton = null; } if (va.y < -3) { this.topo = Math.min(1, -va.y / 25); ev('aterriza', { v: -va.y, p: copia(this.pos) }); } this.vel = mas(va, piso.n, -Math.min(0, punto(va, piso.n))); if (piso.n.y > 0.985) this.vel.y = 0; }
      this.enSuelo = true; this.nSuelo = piso.n; this.pisado = piso.s; this.saltosAire = 0; this.pared = null; this.repetidas = 0; this.ultimaPared = null;
    } else { this.enSuelo = false; if (era) this.slide = false; }
  }
  /** Lanza al jugador (explosiones, rebotes): suelta suelo y pared. */
  lanzar(v: V3): void { this.vel = v; this.enSuelo = false; this.pared = null; this.impulso = null; this.trepa = null; this.riel = null; this.barra = null; this.pisoton = null; this.tCoyote = 9; }
}

function girarHacia(h: V3, d: V3, tope: number): V3 {
  const s = largoH(h); if (s < 0.5) return h;
  const a = Math.atan2(h.x, h.z), g = difAng(Math.atan2(d.x, d.z), a); if (Math.abs(g) > 2.3) return h; // hacia atrás se frena, no se gira
  const n = a + lim(g, -tope, tope); return v3(Math.sin(n) * s, 0, Math.cos(n) * s);
}
