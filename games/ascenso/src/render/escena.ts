// La escena: cielo, sol con sombras, cámara con peso, efectos y posproceso. Lee la partida; nunca la cambia.
import { Color, DirectionalLight, HemisphereLight, Mesh, NoToneMapping, PCFShadowMap, PerspectiveCamera, PointLight, Quaternion, Scene, SphereGeometry, Vector3, WebGLRenderer } from 'three';
import { Cazador, HIERROS, Pendulo, type ClaseId } from '../sim/clases.ts';
import { N } from '../sim/numeros.ts';
import type { Clave, Enemigo } from '../sim/enemigos.ts';
import type { Partida, Sucedido } from '../sim/partida.ts';
import { copia, difAng, dist, lim, mas, mezcla, mirada, unidad, v3, type V3 } from '../sim/vec.ts';
import { toca } from '../sim/zonas.ts';
import { Polvo } from './aire.ts';
import { Arma } from './armas.ts';
import { Castillo3D } from './castillo3d.ts';
import { Efectos } from './efectos.ts';
import { CONTORNO } from './figuras.ts';
import { Muestra } from './muestra.ts';
import { U, matCielo } from './materiales.ts';
import { AIRE, P } from './paleta.ts';
import { Revelado } from './revelado.ts';
import { PSX } from './psx.ts';

/** Segundos de reloj a altura de la línea: 0 abajo, 1 toda la sala de noche. */
export function fraccion(s: number): number { const T = [[180, 0.04], [120, 0.15], [100, 0.22], [60, 0.42], [30, 0.66], [10, 0.9], [0, 1]]; for (let i = 1; i < T.length; i++) if (s >= T[i][0]) { const [a, b] = [T[i - 1], T[i]]; return a[1] + ((b[1] - a[1]) * (a[0] - Math.min(s, 180))) / (a[0] - b[0]); } return 1; }

/** Segundos que dura la presentación de un jefe. */
const PRESENTA = 5; /** Cuándo se planta el jefe: ahí tiembla el piso y sale su nombre. */ const PLANTA = 2.1;
/** Alto aproximado de la imagen retro, en puntos: suave y fuerte. */
const LINEAS = [0, 540, 360];
/** Lo que el jugador elige en el menú de opciones y toca a la imagen. */
export interface Ajustes { fov: number; sacudida: number; destellos: number; calidad: number; retro: number }
export class Vista {
  ajustes: Ajustes = { fov: 100, sacudida: 1, destellos: 1, calidad: 3, retro: 1 }; /** Quien pide menos movimiento no recibe sacudidas, inclinaciones ni golpes de campo de visión. */ calma = false; private ocaso = 0; private avisa = 0;
  r: WebGLRenderer; camara = new PerspectiveCamera(N.camara.fov, 1, 0.08, 1600); escena = new Scene(); private rev: Revelado;
  private sol = new DirectionalLight(0xffffff, 3); private cielo: Mesh; private amb = new HemisphereLight(0xffffff, 0x000000, 1); private focos: PointLight[] = [];
  castillo: Castillo3D | null = null; efectos: Efectos | null = null; arma: Arma | null = null; private partida: Partida | null = null;
  private fov: number = N.camara.fov; private roll = 0; private temblor = 0; private patada = 0; private baja = 0; private herido = 0; private lento = 0; private vel = 0; private yaw = 0; private pitch = 0; private linea = 0.22; private gesto = 0; private moja = 0; private borde = 0.22; private aire = 'fragua' as keyof typeof AIRE; private previa: V3 = v3(); private ojoY = N.cuerpo.ojo;
  private calido = new Color(P.solInicio); /** Cuánta luz queda: baja con el reloj y vuelve de golpe al ganar tiempo. */ private dia = 1; private cuadros = 0; private polvo = new Polvo(); /** Franjas de cine: segundos que les quedan y cuánto asoman. */ private tFranja = 0; private franja = 0; private hondo = 0; private ensayado = false; /** El jefe que se presenta acaba de llegar a su lugar. */ alPlantar: (e: Enemigo) => void = () => {}; private cita: { e: Enemigo; t: number; lado: number; planta: boolean; /** Ángulo elegido, el más despejado. */ a?: number } | null = null; /** Una mitad cayó: el sonido la quiere saber. */ alCaer: (p: V3, agua: boolean) => void = () => {}; private tintes = { brasa: new Color(P.solBajo), noche: new Color(P.indigo), hondo: new Color(P.noche), sol: new Color(), cima: new Color(P.solCima) }; escalaPix = 1; private lentos = 0; private rapidos = 0; ms = 8; private colores = { amb: new Color(), reb: new Color(), cen: new Color(), nie: new Color() };

  constructor(canvas: HTMLCanvasElement) {
    this.r = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); this.r.shadowMap.enabled = true; this.r.shadowMap.autoUpdate = false; this.r.shadowMap.type = PCFShadowMap; this.r.toneMapping = NoToneMapping; this.r.info.autoReset = false;
    this.cielo = new Mesh(new SphereGeometry(700, 48, 32), matCielo()); this.cielo.frustumCulled = false; this.cielo.renderOrder = -1; this.escena.add(this.cielo, this.polvo.o, this.amb, this.sol, this.sol.target);
    const s = this.sol.shadow; this.sol.castShadow = true; s.mapSize.set(2048, 2048); Object.assign(s.camera, { left: -52, right: 52, top: 52, bottom: -52, near: 1, far: 260 }); s.bias = -0.0004; s.normalBias = 0.06; for (let i = 0; i < 3; i++) { const l = new PointLight(P.peligro, 0, 42, 1.5); this.focos.push(l); this.escena.add(l); }
    this.rev = new Revelado(this.r); this.medir();
  }
  medir(): void { const w = innerWidth, h = innerHeight, retro = this.ajustes.retro > 0 && !PSX.on, real = h * devicePixelRatio, lado = Math.max(1, Math.round(real / LINEAS[this.ajustes.retro] || 1)) + (this.escalaPix < 0.8 ? 1 : 0); this.r.domElement.style.imageRendering = retro ? 'pixelated' : ''; // en retro, cada punto ocupa un cuadro entero de pantalla
    this.r.setPixelRatio(retro ? devicePixelRatio / lado : Math.min(devicePixelRatio, [0.6, 0.8, 1, 1.5][this.ajustes.calidad]) * this.escalaPix); this.r.setSize(w, h, false); this.rev.medir(w * this.r.getPixelRatio(), h * this.r.getPixelRatio()); this.camara.aspect = w / h; this.camara.updateProjectionMatrix(); if (this.arma) { this.arma.camara.aspect = w / h; this.arma.camara.updateProjectionMatrix(); } this.pieza?.medir(w, h); this.rev.u.uAsp.value = w / h; const px = Math.max(1 / 1080, 0.75 / (h * this.r.getPixelRatio())); CONTORNO.uPx.value.set((px * h) / w, px); PSX.media.value.set((PSX.lineas * w) / h / 2, PSX.lineas / 2); }
  /** Aplica las opciones: resolución, sombras, resplandor y ángulo de visión. */
  ajustar(a: Ajustes): void { this.ajustes = a; if (PSX.on !== a.retro > 2) { PSX.on = a.retro > 2; for (const e of [this.escena, this.arma?.escena]) e?.traverse((o) => { const m = (o as Mesh).material; for (const q of Array.isArray(m) ? m : m ? [m] : []) q.needsUpdate = true; }); } U.uRetro.value = this.rev.u.uRetro.value = a.retro > 0 && a.retro < 3 ? 1 : 0; const m = [512, 1024, 2048, 2048][a.calidad], s = this.sol.shadow; this.sol.castShadow = a.calidad > 0; if (s.mapSize.x !== m) { s.mapSize.set(m, m); s.map?.dispose(); s.map = null; } this.rev.resplandor = a.calidad > 0; this.rev.u.uBrillo.value = 0.5 * (0.4 + 0.6 * a.destellos); this.escalaPix = 1; this.rev.muestras = a.calidad > 2 && (!a.retro || PSX.on) ? 4 : 0; this.medir(); }
  /** Prepara la vista de una partida nueva. Sin arma, sirve de fondo para el título. */
  empezar(g: Partida, conArma = true): void {
    if (this.castillo) { this.escena.remove(this.castillo.raiz); this.castillo.liberar(); } if (this.efectos) this.escena.remove(this.efectos.raiz);
    this.partida = g; this.castillo = new Castillo3D(g); this.efectos = new Efectos(); this.efectos.alCaer = (p, a) => { this.alCaer(p, a); }; this.cita = null; this.tFranja = this.franja = 0; this.escena.add(this.castillo.raiz, this.efectos.raiz); this.vitrina(conArma ? g.clase.id : null, HIERROS[g.clase.id].indexOf(g.clase.arma));
    this.linea = this.borde = fraccion(g.reloj); this.aire = g.castillo.tramos[g.tramo].region; this.pintarAire(1); this.roll = this.herido = this.temblor = this.baja = this.ocaso = this.avisa = 0; this.previa = copia(g.jugador.pos); this.yaw = g.jugador.yaw; this.medir(); if (conArma && !this.ensayado) { this.ensayado = true; this.efectos.ensayar(); this.rev.compilar(this.escena, this.camara); }
  }
  /** Cambia el arma en pantalla: en el menú se exhibe, en la partida se empuña. */
  /** `corre`: cuánto se aparta hacia la derecha, en anchos de pantalla. */
  vitrina(c: ClaseId | null, cual = 0, corre = 0): void { this.mostrar(null); this.arma?.liberar(); this.arma = c ? new Arma(c, cual) : null; if (this.arma) { this.arma.camara.aspect = innerWidth / innerHeight; if (corre) this.arma.camara.setViewOffset(innerWidth, innerHeight, -innerWidth * corre, 0, innerWidth, innerHeight); this.arma.camara.updateProjectionMatrix(); } }
  /** Lo que el cuaderno tiene abierto; null lo guarda. */ private pieza: Muestra | null = null;
  mostrar(k: Clave | null): void { this.pieza?.liberar(); this.pieza = k ? new Muestra(k) : null; this.pieza?.medir(innerWidth, innerHeight); }
  suceso(s: Sucedido): void {
    const g = this.partida!; this.efectos!.suceso(s, g); this.arma?.suceso(s); const d = s.d, S = (x: number): void => { this.temblor = Math.min(1.4, this.temblor + x * N.camara.sacude * (this.calma ? 0 : this.ajustes.sacudida)); };
    switch (s.t) {
      case 'herido': this.herido = 1; S(0.5); break; case 'golpe': S(0.09); break; case 'muerte': S(d.tipo === 'remate' ? 0.3 : 0.16); break; case 'aterriza': this.baja = Math.min(0.42, d.v * 0.016); if (d.v > 18) S(0.25); break; case 'riel': this.baja = 0.16; this.patada = Math.max(this.patada, 0.35); break; case 'riel-fin': if (d.como === 'salto') this.patada = 0.5; break; case 'impulso': case 'embiste': case 'lance': this.patada = 1; break; case 'lance-fin': this.patada = 0.6; break; case 'honda': this.patada = 0.7 + 0.5 * d.k; S(0.12 + 0.2 * d.k); break; case 'jala': S(0.2); break; case 'hebra-choca': S(0.22); break; case 'cierre-fin': S(0.8); this.patada = 1; break;
      case 'brota': this.castillo!.brota(d.tramos); break; case 'poda': this.castillo!.poda(d.tramos); break;
      case 'encierro': this.tFranja = Math.max(this.tFranja, 1.3); S(0.4); break; case 'remate': this.tFranja = Math.max(this.tFranja, 0.95); this.patada = 1; break; case 'acto': if (d.ps.length) S(0.5); break; case 'planta': S(lim(1 - dist(d.p, g.jugador.pos) / 26, 0, 1) * (d.k === 'guardian' ? 0.7 : 0.25)); break;
      case 'zona': S(d.r > 40 ? 0.45 : lim(1 - dist(d.p, g.jugador.pos) / 22, 0, 1) * 0.4); break; case 'revienta': S(0.22); break; case 'fase': case 'dia-cae': S(0.8); break; case 'jefe-muere': S(1.2); this.patada = 1; break; case 'fin': if (d.f === 'gano') this.ocaso = 0.001; break;
      case 'explosion': S(lim(1 - dist(d.p, g.jugador.pos) / 24, 0, 1) * 0.55); break; case 'cohete': this.pitch += 0.012; break; case 'escopeta': S(0.2); this.patada = 0.4; break; case 'parry': S(d.perfecto ? 0.35 : 0.15); this.patada = d.perfecto ? 0.7 : 0.2; break; case 'onda': S(lim(1 - dist(d.p, g.jugador.pos) / 26, 0, 1) * 0.6); break; case 'tajo-paso': S(0.16); break; case 'tajo-fin': S(0.8); this.patada = 1; break;
      case 'region': this.tFranja = 2.1; break; case 'patea': this.pitch -= 0.02; break; case 'patada': S(0.24); this.patada = Math.max(this.patada, 0.3); break; case 'estampa': case 'bolos': S(0.3 * lim(1 - dist(d.p, g.jugador.pos) / 26, 0, 1)); break; case 'ejecuta': S(0.5); this.patada = 0.7; break; case 'pisa': this.patada = 0.6; break; case 'pisoton': S(0.4 + d.h * 0.03); break; case 'bota': this.patada = 0.7; break; case 'dorada': this.patada = 1; break;
      case 'tiempo': if (d.s > 0) { this.borde = Math.max(this.borde, this.linea); this.gesto = Math.min(0.3, this.gesto + 0.025 + d.s * 0.012); this.moja = 1; } break; case 'sello-entra': case 'sello-sale': this.previa = copia(g.jugador.pos); this.patada = 1; break; case 'sello-falla': case 'caida': this.previa = copia(g.jugador.pos); this.herido = 0.8; break;
    }
  }
  private pintarAire(k: number): void { const A = AIRE[this.aire], c = this.colores; for (const [a, h] of [[c.amb, A.ambiente], [c.reb, A.rebote], [c.cen, A.cenit], [c.nie, A.niebla]] as const) a.lerp(new Color(h), k); this.amb.color.copy(c.amb); this.amb.groundColor.copy(c.reb); this.fuerza += (A.fuerza * 4 - this.fuerza) * k; U.uCenit.value.copy(c.cen); U.uNiebla.value.copy(c.nie); }

  /** Presenta a un jefe: la cámara va hasta él, lo mira desde abajo y vuelve. Con null, vuelve ya. */
  presentar(e: Enemigo | null): void { if (e) this.cita = { e, t: 0, lado: Math.random() < 0.5 ? -1 : 1, planta: false }; else if (this.cita) this.cita.t = Math.max(this.cita.t, PRESENTA - 0.35); }
  get presentando(): boolean { return !!this.cita; }
  /** Mueve la cámara de la presentación, sobre la que ya dejó el jugador. */
  private citar(g: Partida, dt: number): void {
    const q = this.cita!; q.t += dt; if (q.t >= PLANTA && !q.planta) { q.planta = true; this.temblor = Math.max(this.temblor, 1.1 * this.ajustes.sacudida); this.alPlantar(q.e); } if (q.t >= PRESENTA) { this.cita = null; return; } const e = q.e, c = this.camara, s = (x: number): number => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); }, k = s(q.t / 0.55) * s((PRESENTA - q.t) / 0.35), o = e.centro, p = c.position, l = Math.max(e.alto * 1.15, e.radio * 2.2) + 3.2, hacia = (x: number): V3 => unidad(v3(Math.sin(x), -0.13, Math.cos(x))), hueco = (x: number): number => Math.min(l, (g.mundo.rayo(mas(o, hacia(x), e.radio), hacia(x), l)?.t ?? l) + e.radio - 0.6), a0 = q.a ??= [0.45, -0.45, 1, -1, 1.7, -1.7, 2.4, -2.4, 3.1].map((x) => Math.atan2(p.x - o.x, p.z - o.z) + x * q.lado).reduce((x, y) => (hueco(y) > hueco(x) + 0.5 ? y : x)), a = a0 - q.lado * 0.25 * (q.t / PRESENTA), d = hacia(a), r = hueco(a), m = mas(o, d, Math.max(e.radio + 2, r)), w = c.getWorldDirection(this.mira);
    const x = p.x + w.x * 20, y = p.y + w.y * 20, z = p.z + w.z * 20; c.position.set(p.x + (m.x - p.x) * k, p.y + (m.y - p.y) * k, p.z + (m.z - p.z) * k); c.up.set(0, 1, 0); const mira = lim(this.entra(e, q.t).y, -7, 9) * 0.55, tb = this.temblor * this.temblor * 0.16; c.lookAt(x + (o.x - x) * k, y + (o.y + 0.4 + mira - y) * k + Math.sin(q.t * 61) * tb, z + (o.z - z) * k + Math.cos(q.t * 47) * tb); c.updateMatrixWorld();
  }
  /** De dónde viene cada uno: el Fraguador sale del yunque, la Veleta baja en tirabuzón, la Campana se suelta de su cadena y el Sol y el Día descienden. Corrimiento en altura, giro y vaivén. */
  private entra(e: Enemigo, t: number): { y: number; giro: number; cae: number } {
    const k = lim((t - 0.45) / (PLANTA - 0.45), 0, 1), r = 1 - k, d = Math.max(0, t - PLANTA), rebote = Math.exp(-d * 3.4);
    if (e.k === 'fraguador') return { y: -e.alto * 1.25 * r * r * (0.92 + 0.08 * Math.cos(k * 40)), giro: 0, cae: 0 };
    if (e.k === 'veleta') return { y: 24 * r * r, giro: 13 * r * r, cae: 0 };
    if (e.k === 'campana') return { y: d ? Math.abs(Math.sin(d * 7)) * 1.1 * rebote : 26 * (1 - k * k), giro: 0, cae: d ? Math.sin(d * 5.2) * 0.3 * rebote : 0 };
    return { y: 20 * r * r * r, giro: 4 * r * r, cae: 0 };
  }
  /** Mientras dura, el jefe termina de forjarse y mira a la cámara: la simulación está quieta y no lo mueve. */
  private posar(q: { e: Enemigo; t: number }): void { const f = this.efectos!.figuras.get(q.e.id), c = this.camara.position; if (!f) return; f.raiz.visible = true; f.raiz.scale.x = f.raiz.scale.y; const n = this.entra(q.e, q.t); f.raiz.visible = q.t > 0.45; f.mat.uniforms.uNace.value = lim((q.t - 0.45) / 1.2, 0, 1); f.raiz.position.y += n.y; f.raiz.rotation.z = n.cae; f.raiz.rotation.y = Math.atan2(c.x - q.e.pos.x, c.z - q.e.pos.z) + 0.35 - q.t * 0.1 + n.giro; }
  private mira = new Vector3();
  /** Dibuja un cuadro. `alfa` interpola entre el paso anterior y el actual; la mirada va directo del ratón. */
  dibujar(g: Partida, dt: number, alfa: number, antes: V3, yaw: number, pitch: number): void {
    const j = g.jugador, C = N.camara; U.uT.value += dt; const base = mezcla(antes, j.pos, alfa), agachado = j.alto < N.cuerpo.alto - 0.1; this.ojoY += ((agachado ? N.cuerpo.ojoSlide : N.cuerpo.ojo) - this.ojoY) * Math.min(1, dt * 14);
    this.previa = Math.hypot(base.x - this.previa.x, base.y - this.previa.y, base.z - this.previa.z) > 4 ? mezcla(this.previa, base, 0.5) : v3(base.x, this.previa.y + (base.y - this.previa.y) * Math.min(1, j.enSuelo ? dt * 32 : 1), base.z);
    if (this.calma) this.patada = this.baja = 0; const s = j.rapidez, exceso = this.calma ? 0 : lim((s - N.suelo.velocidad) / 14, 0, 1); this.vel += (lim((s - 12) / 15, 0, 1) - this.vel) * Math.min(1, dt * 7); this.patada = Math.max(0, this.patada - dt * 3.4); this.baja += (0 - this.baja) * Math.min(1, dt * 9); this.herido = Math.max(0, this.herido - dt * 1.9); this.temblor = Math.max(0, this.temblor - dt * 2.6);
    const enriel = j.riel ? 1 : 0, lateral = -(j.vel.x * -Math.cos(yaw) + j.vel.z * Math.sin(yaw)) * C.rollCorrer, meta = j.pared ? j.pared.lado * -C.rollPared : j.slide ? 0.05 + lateral : enriel ? lateral * 1.5 : lateral * 0.4; this.roll += ((this.calma ? 0 : lim(meta, -0.3, 0.3)) - this.roll) * Math.min(1, dt * C.suave); this.pitch *= Math.exp(-dt * 12);
    this.fov += (this.ajustes.fov + exceso * C.fovVel + this.patada * C.fovImpulso - this.fov) * Math.min(1, dt * 10); if (Math.abs(this.camara.fov - this.vfov()) > 0.01) { this.camara.fov = this.vfov(); this.camara.updateProjectionMatrix(); }
    const t = this.temblor * this.temblor, w = U.uT.value * 38, tx = Math.sin(w) * t * 0.03 + Math.sin(w * 2.3) * t * 0.014, ty = Math.cos(w * 1.3) * t * 0.03, d = mirada(yaw + tx, lim(pitch + ty + this.pitch, -1.55, 1.55)); this.camara.position.set(this.previa.x, this.previa.y + this.ojoY - this.baja, this.previa.z); this.camara.up.set(0, 1, 0); this.camara.lookAt(this.previa.x + d.x, this.previa.y + this.ojoY - this.baja + d.y, this.previa.z + d.z); this.camara.rotateZ(this.roll + tx * 0.6);
    this.camara.updateMatrixWorld(); if (this.cita) this.citar(g, dt); this.mundo(g, dt, this.camara.position);
    if (this.arma) { this.arma.camara.updateMatrixWorld(); const so = U.uSol.value.clone().applyQuaternion(new Quaternion().copy(this.camara.quaternion).invert()); this.arma.actualizar(g, dt, U.uLinea.value.x, so, difAng(yaw, this.yaw), pitch - this.efPitch, this.roll); } this.yaw = yaw; this.efPitch = pitch;
    this.efectos!.actualizar(g, dt, this.camara, this.arma ? this.arma.mano(this.camara) : j.ojo); if (this.cita) this.posar(this.cita);
    const f = this.rev.u, cl = g.clase, tajo = cl instanceof Cazador && cl.tajo ? 1 : 0; this.lento += (tajo - this.lento) * Math.min(1, dt * 14); f.uLento.value = this.lento; this.dora += ((g.dorada > 0 ? 1 : 0) - this.dora) * Math.min(1, dt * 5); f.uDora.value = this.dora < 0.01 ? 0 : this.dora; f.uT.value = U.uT.value; this.tFranja -= dt; this.franja += ((this.cita || (this.tFranja > 0 && !this.calma) ? 1 : 0) - this.franja) * Math.min(1, dt * 7); f.uBandas.value = this.franja < 0.01 ? 0 : this.franja * (this.cita ? 1 : 0.6); const cam = this.camara.position, sobre = this.castillo!.sobre(cam); this.hondo += ((sobre === null ? 0 : 1) - this.hondo) * Math.min(1, dt * 16); f.uHondo.value = this.hondo < 0.01 ? 0 : this.hondo; f.uVel.value = Math.max(this.vel, (cl instanceof Pendulo && cl.lance) || (cl instanceof Cazador && cl.embiste) || j.impulso ? 0.9 : 0); const zona = g.zonas.some((z) => !z.barra && toca(z, j.pos, j.alto)) ? 1 : 0; this.avisa += (zona - this.avisa) * Math.min(1, dt * 12); f.uAvisa.value = this.avisa * (0.7 + 0.3 * Math.sin(U.uT.value * 14)); f.uHerido.value = Math.max(this.herido * 0.8 * (0.35 + 0.65 * this.ajustes.destellos), (g.infinito ? g.reloj < 15 : j.vida < 30) ? 0.35 + 0.12 * Math.sin(U.uT.value * 5) : 0); f.uAb.value = PSX.on ? 0 : this.vel * 0.006 + this.patada * 0.02 + this.herido * 0.016; f.uNoche.value = lim((U.uLinea.value.x - 0.7) / 0.3, 0, 1); this.render();
  }
  private dora = 0; private efPitch = 0; private fuerza = 4;
  private vfov(): number { return (2 * Math.atan(Math.tan((this.fov * Math.PI) / 360) / Math.max(1.2, this.camara.aspect)) * 180) / Math.PI; }
  /** Lo que comparten la partida y el título: aire, sol, línea y focos. */
  private mundo(g: Partida, dt: number, ojo: { x: number; y: number; z: number }): void {
    const c = g.castillo.tramos[g.tramo], avance = g.infinito ? 0.5 - 0.5 * Math.cos((c.paso / 30) * Math.PI) : c.paso / Math.max(1, g.castillo.pasos.length - 1); this.aire = c.region; this.pintarAire(Math.min(1, dt * 1.2));
    const x0 = lim((g.reloj - 6) / 84, 0, 1), meta = x0 * x0 * (3 - 2 * x0) * (1 - this.ocaso); this.dia += (meta - this.dia) * Math.min(1, dt * (meta > this.dia ? 3 : 1.1)); const D = this.dia, vuelve = this.moja * 0.3 * this.ajustes.destellos, T = this.tintes;
    const el = ((7 + (47 - 26 * avance) * D) * Math.PI) / 180, az = 0.7, sol = U.uSol.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), f = Math.max(fraccion(g.reloj), this.ocaso); if (this.ocaso) this.ocaso = Math.min(1, this.ocaso + dt * 0.7);
    T.sol.set(P.solInicio).lerp(T.cima, avance).lerp(T.brasa, lim((0.75 - D) / 0.6, 0, 1)); U.uSolColor.value.copy(T.sol); this.sol.color.copy(T.sol); this.sol.intensity = 4.5 * (0.16 + 0.84 * D + vuelve) * (1 - 0.9 * this.ocaso);
    const oscuro = 1 - D; this.amb.color.lerp(T.noche, oscuro * 0.7); this.amb.groundColor.lerp(T.noche, oscuro * 0.6); this.amb.intensity = this.fuerza * (0.5 + 0.5 * D + vuelve); U.uCenit.value.lerp(T.brasa, lim((0.85 - D) / 0.5, 0, 1) * 0.55).lerp(T.noche, lim((0.4 - D) / 0.4, 0, 1) * 0.8); U.uNiebla.value.lerp(T.hondo, oscuro * 0.62); U.uDia.value = D;
    U.uEstilo.value += (g.estilo.rango / 4 - U.uEstilo.value) * Math.min(1, dt * 3); U.uPaso.value.set(g.jugador.pos.x, g.jugador.pos.z, U.uPaso.value.z + dt * (4 + g.jugador.rapidez * 0.35), g.jugador.rapidez); this.r.shadowMap.needsUpdate = this.cuadros++ % 2 === 0;
    const tx = 104 / 2048, x = Math.round(ojo.x / tx) * tx, y = Math.round(ojo.y / tx) * tx, z = Math.round(ojo.z / tx) * tx; this.sol.target.position.set(x, y, z); this.sol.position.set(x + sol.x * 130, y + sol.y * 130, z + sol.z * 130);
    this.linea += (f - this.linea) * Math.min(1, dt * 6); this.gesto = Math.max(0, this.gesto - dt * 0.13); this.moja = Math.max(0, this.moja - dt * 0.85); this.borde += (this.linea - this.borde) * Math.min(1, dt * 1.2); U.uLinea.value.set(Math.max(0.015, this.linea - this.gesto), this.borde, this.moja, g.reloj < 30 ? 2 : 1.15);
    this.castillo!.actualizar(dt, ojo); this.polvo.o.visible = this.ajustes.calidad > 0 && !g.fin; this.polvo.actualizar(this.aire, dt, this.r.domElement.height); const fs = this.castillo!.focos.map((q) => ({ q, l: dist(q.p, ojo as V3) })).filter((q) => q.l < 90).sort((a, b) => a.l - b.l); this.focos.forEach((l, i) => { const q = fs[i]; l.intensity = q ? q.q.k * 0.42 * lim((90 - q.l) / 25, 0, 1) * (0.92 + 0.08 * Math.sin(U.uT.value * 7 + i * 2)) : 0; if (q) { l.position.set(q.q.p.x, q.q.p.y, q.q.p.z); l.color.set(q.q.h).lerp(this.calido, 0.38); } });
  }
  /** Fondo del título: el castillo-árbol entero, girando despacio. */
  orbitar(g: Partida, dt: number): void {
    U.uT.value += dt; const a = U.uT.value * 0.035 + 2.4, b = { min: v3(1e9, 1e9, 1e9), max: v3(-1e9, -1e9, -1e9) }; for (const c of g.castillo.tramos) for (const v of c.vols) for (const k of ['x', 'y', 'z'] as const) { b.min[k] = Math.min(b.min[k], v.min[k]); b.max[k] = Math.max(b.max[k], v.max[k]); } const m = mezcla(b.min, b.max, 0.5), r = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * 0.62 + 60;
    this.camara.fov = 48; this.camara.updateProjectionMatrix(); this.camara.position.set(m.x + Math.sin(a) * r, m.y - 34, m.z + Math.cos(a) * r); this.camara.up.set(0, 1, 0); this.camara.lookAt(m.x, m.y + 14, m.z); this.mundo(g, dt, this.camara.position); U.uRango.value.set(140, 950, 0.8); this.efectos!.actualizar(g, dt, this.camara, g.jugador.pos); this.pieza?.exhibir(dt, this.calma); this.arma?.exhibir(dt, this.mira.copy(U.uSol.value).applyQuaternion(this.camara.quaternion.clone().invert()), this.calma); const f = this.rev.u; f.uAvisa.value = f.uVel.value = f.uHerido.value = f.uAb.value = f.uLento.value = f.uNoche.value = f.uHondo.value = f.uBandas.value = f.uDora.value = 0; this.render(); U.uRango.value.set(PSX.on ? 14 : 30, PSX.on ? 210 : 420, PSX.on ? 0.94 : 0.86);
  }
  private render(): void { this.r.info.reset(); this.rev.dibujar(this.escena, this.camara, this.cita ? null : this.pieza ?? this.arma); }
  /** Baja o sube la resolución interna según lo que tarde el cuadro. */
  adaptar(ms: number): void { this.ms += (ms - this.ms) * 0.05; if (this.ms > (this.escalaPix > 0.8 ? 19 : 21)) this.lentos++; else this.lentos = 0; if (this.ms < 11) this.rapidos++; else this.rapidos = 0; if (this.lentos > 45 && this.rev.muestras) { this.rev.muestras = 0; this.lentos = 0; this.ms = 16; } else if (this.lentos > 90 && this.escalaPix > 0.6 && this.ajustes.calidad > 0) { this.escalaPix -= 0.12; this.lentos = 0; this.medir(); } else if (this.rapidos > 900 && this.escalaPix < 1) { this.escalaPix = Math.min(1, this.escalaPix + 0.12); this.rapidos = 0; this.medir(); } }
}
