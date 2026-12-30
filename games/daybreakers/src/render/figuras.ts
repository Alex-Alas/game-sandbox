// Las criaturas puestas en escena: arma las piezas de cada una, las viste con su material y su línea de tinta, y las mueve a quince dibujos por segundo.
import { BackSide, BufferAttribute, type BufferGeometry, Color, GreaterDepth, Group, Mesh, ShaderMaterial, type Texture, Vector2, Vector4 } from 'three';
import { N } from '../sim/numeros.ts';
import { VOLADOR, type Clave, type Enemigo } from '../sim/enemigos.ts';
import { ELENCO } from './bestiario.ts';
import { matEnemigo, U } from './materiales.ts';
import { P } from './paleta.ts';
import { pintando, pintar } from './pintor.ts';
import type { Criatura, Partes } from './oficio.ts';
import { TRASTOS } from './trastos.ts';
import type { LienzoId } from '../sim/lienzos.ts';

export const ALTO: Record<Clave, number> = { enjambre: 1.85, tirador: 2.2, guardian: 2.75, vigia: 1.5, plomada: 1.8, zarza: 2, arpia: 1.1, guiverno: 2.3, mortero: 2, anguila: 1, rondana: 1.7, muela: 1.7, devana: 1.8, desvelado: 2, coro: 1.9, nodriza: 3.8, alfil: 2.6, tintero: 1.9, gota: 0.7, estatica: 1.9, sahumador: 2.3, rezagado: 2, seta: 1.9, armazon: 2.1, calamar: 1.7, semaforo: 2.5, cerrojo: 1.7, farsante: 2.2, ratero: 1.9, gato: 0.5, preso: 2.4, tinaja: 0.85, gong: 2.3, caldero: 1.2, campana: 6, fraguador: 7.4, veleta: 3.8, astro: 5.2, tipografa: 7.6, aerostato: 8.2, ancla: 6.2, juez: 6.2, nucleo: 2.3, dia: 9 };
/** Color del canto de cada élite: ígneo, veloz, acorazado. */
/** Línea de contorno: la misma forma inflada unos píxeles y vista del revés. Se enciende cuando está por pegar y toma el color del élite. */
export const CONTORNO = { on: true, uPx: { value: new Vector2(1 / 960, 1 / 540) } };
export const matContorno = (h: number = P.canto, piel: Texture | null = null): ShaderMaterial => new ShaderMaterial({ side: BackSide, defines: piel ? { PINTADO: 1 } : {}, uniforms: { uPiel: { value: piel }, uPx: CONTORNO.uPx, uColor: { value: new Color(h) }, uGrosor: { value: 1.6 }, /** Corrida de la plancha: la línea se imprime al lado del cuerpo. */ uCorre: { value: new Vector2() }, uNiebla: U.uNiebla, uRango: U.uRango },
  vertexShader: `attribute vec3 suave; uniform vec2 uPx; uniform float uGrosor; uniform vec2 uCorre; varying float vLejos; varying vec2 vPiel;
    #include <skinning_pars_vertex>
    void main(){ vec3 transformed = position, objectNormal = suave;
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <skinning_vertex>
    vPiel = uv; vec4 w = modelMatrix*vec4(transformed,1.); vLejos = distance(w.xyz,cameraPosition); vec4 c = projectionMatrix*viewMatrix*w; vec2 d = (projectionMatrix*viewMatrix*vec4(normalize(mat3(modelMatrix)*objectNormal+1e-6),0.)).xy/uPx; d *= 1./max(length(d),1e-4); c.xy += d*uPx*2.*min(uGrosor, 34./max(vLejos,1.))*c.w; c.xy += uCorre*c.w*min(1.,9./max(vLejos,1.)); vec4 f = projectionMatrix*viewMatrix*vec4(w.xyz + normalize(w.xyz-cameraPosition)*.55,1.); c.z = f.z/f.w*c.w; gl_Position = c; }`,
  fragmentShader: `uniform sampler2D uPiel; uniform vec3 uColor,uNiebla,uRango; varying float vLejos; varying vec2 vPiel; void main(){ if (vLejos < .8) discard;
    #ifdef PINTADO
    if (texture2D(uPiel,vPiel).a < .5) discard;
    #endif
    gl_FragColor = vec4(mix(uColor,uNiebla,smoothstep(uRango.x,uRango.y,vLejos)*uRango.z*.45),1.); }` });
/** Deja hecha una criatura entera (formas, piel y normales del contorno) de a ratos: después, cada ejemplar solo la usa. */
export function* forjar(k: Clave): Generator<void, void> {
  const c = ELENCO[k]; if (hechas[k] && (!c.piel || pieles[k])) return; const m = { ...(hechas[k] ?? c.partes()) }; yield; const piel = c.piel ? yield* pintando(m, c.piel) : null; if (c.piel && pieles[k]) return;
  if (!SIN_LINEA.has(k)) for (const n in m) { yield; suavizar(m[n]); } hechas[k] = m; if (piel) pieles[k] = piel;
}
/** Normales promediadas por vértice: sin esto el contorno se abre en cada canto vivo. */
export function suavizar(g: BufferGeometry): BufferGeometry {
  if (g.getAttribute('suave')) return g; const p = g.getAttribute('position'), n = g.getAttribute('normal'), m = new Map<string, [number, number, number]>(), ll = (i: number): string => `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`, a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const k = ll(i), v = m.get(k) ?? [0, 0, 0]; v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); m.set(k, v); }
  for (let i = 0; i < p.count; i++) { const v = m.get(ll(i))!; let l = Math.hypot(...v); if (l < 1e-3) { v[0] = n.getX(i); v[1] = n.getY(i); v[2] = n.getZ(i); l = 1; } a[i * 3] = v[0] / l; a[i * 3 + 1] = v[1] / l; a[i * 3 + 2] = v[2] / l; } g.setAttribute('suave', new BufferAttribute(a, 3)); return g;
}
const SIN_LINEA = new Set<Clave>(['caldero', 'tinaja', 'gong', 'gato', 'dia']), LINEA = [P.tinta, P.peligro, P.correr, P.tiempo, P.solCima].map((h, i) => new Color(h).multiplyScalar(i ? 1.5 : 1)), AVISO = new Color(P.aviso).multiplyScalar(1.25), RENDIDO = new Color(P.solCima).multiplyScalar(1.6);
const LINEA_VE = new Color(P.peligro).multiplyScalar(1.5);
const ELITE = [P.canto, P.peligro, P.correr, P.tiempo, P.solCima];
const CLASICOS = new Set<Clave>(['enjambre', 'tirador', 'guardian', 'vigia']);

/** Mancha del cuerpo que solo se pinta donde algo lo tapa: así se sabe quién llegó detrás de una columna. */
const matSilueta = (): ShaderMaterial => new ShaderMaterial({ depthWrite: false, depthFunc: GreaterDepth, uniforms: { uK: { value: 0 }, uColor: { value: new Color(P.aviso) } }, vertexShader: 'void main(){ gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float uK; uniform vec3 uColor; void main(){ vec2 g = mod(floor(gl_FragCoord.xy),4.), m = mod(g,2.), n = floor(g*.5); float t = (4.*(2.*mod(m.x+m.y,2.)+m.y)+2.*mod(n.x+n.y,2.)+n.y+.5)/16.; if (t > uK) discard; gl_FragColor = vec4(uColor,1.); }' });
/** Las piezas de las criaturas nuevas se tallan una vez. */
const hechas: Record<string, Partes> = {}, pieles: Partial<Record<Clave, Texture>> = {};
/** Segundos entre un dibujo y el siguiente: el cuerpo se desliza, las piezas saltan de pose en pose. */

export class Figura {
  /** Segundos que se sostiene cada dibujo: cada mundo anima a su paso. */ static dibujo = 1 / 15;
  private falta = 0; private reloj = Math.random() * 9;
  /** Segundos que le quedan de verse a través de los muros. */ private seVe = 1.5; private silueta = matSilueta(); private tapadas: Mesh[] = []; /** En PRESAGIO se lo ve más rato, y también cuando está por pegar. */ static presagio = false;
  /** Ya terminó de forjarse: no vuelve a aparecer. */ hecha = false;
  /** Cuánto se ve plantado, de 0 a 1. */ private firme = 0; raiz = new Group(); mat: ShaderMaterial; k: Clave; p: Record<string, Mesh> = {}; private fase = Math.random() * 6; private golpe = 0; private nace = 0; private talla: number; private elite: number; private linea: ShaderMaterial | null = null; private lineas: Mesh[] = [];
  private mueve: Criatura['mueve']; /** La tinaja es otra cosa en cada reino. */ private mundo: LienzoId;
  constructor(k: Clave, elite = 0, mundo: LienzoId = 'alba', /** Media criatura: ni contorno ni silueta. */ media = false) {
    this.mundo = mundo;
    this.elite = elite; this.talla = (k === 'vigia' ? 1.15 : k === 'devana' ? 1.15 : CLASICOS.has(k) ? 1.08 : 1) * (elite === 4 ? N.elite.capo : elite ? 1.22 : 1);
    const otro = k === 'tinaja' && mundo !== 'alba', c: Criatura = otro ? TRASTOS[mundo] : ELENCO[k], m = (hechas[otro ? mundo : k] ??= c.partes()), piel = c.piel ? (pieles[k] ??= pintar(m, c.piel)) : null; this.k = k; this.mueve = c.mueve.bind(c); this.mat = matEnemigo(ALTO[k], piel); if (!media && !SIN_LINEA.has(k)) this.linea = matContorno(P.canto, piel); this.mat.uniforms.uCanto.value = new Color(ELITE[elite]).multiplyScalar(elite ? 1.9 : 1); const mk = (n: string, g = n): Mesh => { const x = new Mesh(m[g], this.mat); x.castShadow = true; this.p[n] = x; this.raiz.add(x); x.renderOrder = 3; if (!media) { const s = new Mesh(m[g], this.silueta); s.renderOrder = 2; s.visible = false; this.tapadas.push(s); x.add(s); } if (this.linea) { const l = new Mesh(suavizar(m[g]), this.linea); this.lineas.push(l); x.add(l); } return x; };
    for (const n of Object.keys(m)) { mk(n); if (c.pares?.includes(n)) mk(`${n}S`, n).scale.x = -1; } for (const n in c.cuelga) this.p[c.cuelga[n]].add(this.p[n]);
    this.raiz.scale.setScalar(this.talla); this.raiz.rotation.order = 'YXZ'; if (k === 'caldero' || k === 'tinaja' || k === 'gong' || k === 'preso') this.mat.uniforms.uAlto.value = -1; // encendida la colada, no la olla
  }
  actualizar(e: Enemigo, dt: number): void {
    const p = this.p, u = this.mat.uniforms, v = Math.hypot(e.vel.x, e.vel.z), nace = e.estado === 'nace' && !this.hecha; this.fase += dt * (4 + v * 1.7); this.nace = nace ? Math.max(0, Math.min(1, e.t / 0.9)) : 1; if (this.nace >= 1) this.hecha = true; const cae = nace && e.cae > 0; this.raiz.visible = !nace || e.t > 0; if (cae) this.nace = 1; this.golpe = e.golpeado < 0.12 ? 1 - e.golpeado / 0.12 : 0;
    this.raiz.position.set(e.pos.x, e.pos.y, e.pos.z); const s = this.talla, vuelca = e.lanzado > 0 ? -Math.min(9, e.vuela * 11) * (1 - 0.5 * (e.vez ? 1 : 0)) : e.rendido > 0 ? 0.3 + 0.05 * Math.sin(this.fase * 3) : 0, medio = ALTO[e.k] * s * 0.45; this.raiz.rotation.set(vuelca, e.yaw, 0); if (e.lanzado > 0) { const q = Math.sin(vuelca) * medio; this.raiz.position.x -= Math.sin(e.yaw) * q; this.raiz.position.z -= Math.cos(e.yaw) * q; this.raiz.position.y += medio * (1 - Math.cos(vuelca)); } // gira sobre su centro, no sobre los pies
    if (cae) { const k = Math.max(0, e.t / 0.9), vuela = VOLADOR.has(e.k), q = Math.max(0, 1 - k / 0.72); this.raiz.position.y += e.cae * (vuela ? q * q : 1 - Math.min(1, k / 0.72) ** 2); const a = k > 0.72 && !vuela ? Math.sin(((k - 0.72) / 0.28) * Math.PI) * 0.22 : 0; this.raiz.scale.set(s * (1 + a * 0.6), s * (1 - a), s * (1 + a * 0.6)); } else this.raiz.scale.set(s * (nace ? 0.03 + 0.97 * this.nace * this.nace : 1), s, s); u.uNace.value = this.nace; u.uAviso.value = e.aviso; u.uGolpe.value = Math.max(this.golpe, e.rendido > 0 ? 0.42 + 0.3 * Math.sin(e.rendido * 16) : e.abierto > 0 ? 0.3 + 0.18 * Math.sin(this.fase * 2) : 0, e.arde > 0 ? 0.18 : 0) * (e.jefe ? 0.35 : 1); u.uTemple.value += ((e.quiebre > 0 ? -1 : e.rojo ? 1 : 0) - u.uTemple.value) * Math.min(1, dt * (e.quiebre > 0 ? 14 : 3)); u.uY.value = e.pos.y - (e.k === 'vigia' ? 0.35 : 0);
    if (this.linea) { const q = this.linea.uniforms, r = e.rendido > 0, k = r ? 0.5 + 0.5 * Math.sin(this.fase * 5) : Math.min(1, e.aviso * 1.6), c = q.uColor.value as Color; c.copy(LINEA[this.elite]).lerp(r ? RENDIDO : AVISO, k); q.uGrosor.value = (this.elite ? 2.6 : ALTO[this.k] > 3.5 ? 3 : 2) + 0.5 * k; for (const l of this.lineas) l.visible = CONTORNO.on; }
    if (!e.neutro) { if (!nace) this.seVe -= dt; const P0 = Figura.presagio, k = Math.max(nace ? 0.75 : Math.min(0.75, (this.seVe + (P0 ? 1.5 : 0)) * 0.9), P0 && e.aviso > 0.05 ? 0.4 + 0.4 * e.aviso : 0); this.silueta.uniforms.uK.value = k; (this.silueta.uniforms.uColor.value as Color).copy(LINEA_VE).lerp(AVISO, e.aviso); for (const s of this.tapadas) s.visible = k > 0.03; }
    const a = e.aviso, golpe = e.estado === 'golpe' ? 1 : 0;
    if (!cae && !e.jefe && !e.neutro && e.vida > 0) { const c = a * a, q = golpe * Math.max(0, 1 - e.t * 5), x = s * (nace ? 0.03 + 0.97 * this.nace * this.nace : 1); this.raiz.scale.set(x * (1 + 0.13 * c - 0.1 * q), s * (1 - 0.17 * c + 0.05 * q), s * (1 + 0.08 * c + 0.3 * q)); if (a > 0.72) { const w = Math.sin(this.fase * 31) * 0.035 * (a - 0.72) * 3.5; this.raiz.position.x += Math.cos(e.yaw) * w; this.raiz.position.z -= Math.sin(e.yaw) * w; } } // se encoge al cargar, tiembla justo antes y se estira al pegar
    this.firme += ((e.planta > 0 ? 1 : 0) - this.firme) * Math.min(1, dt * 16); if (this.firme > 0.02 && !cae) { const f = this.firme; this.raiz.scale.x *= 1 + 0.34 * f; this.raiz.scale.z *= 1 + 0.2 * f; this.raiz.scale.y *= 1 - 0.3 * f; this.raiz.rotation.x += 0.3 * f; } // plantado: ancho, bajo y echado adelante. Al que se planta no se lo patea
    if (e.jefe && e.abierto > 0 && !cae) { const h = Math.sin(this.fase * 1.6) * 0.035; this.raiz.scale.y *= 1 + h; this.raiz.scale.x *= 1 - h * 0.6; this.raiz.scale.z *= 1 - h * 0.6; } // sin aire: es el momento de pegarle
    this.fallar(e, nace, dt); this.reloj += dt; this.falta -= dt; if (this.falta <= 0) { this.falta = Math.max(this.falta + Figura.dibujo, 0); this.mueve(this.p, e, this.reloj, this.fase * 0.9); }
  }
  /** El dibujo falla: tajadas corridas, colores planos y la línea fuera de registro, a doce por segundo. Al aparecer, al recibir y, cada tanto, porque sí. */
  static sinFalla = false; private tFalla = 1 + Math.random() * 5; private falla = 0;
  private fallar(e: Enemigo, nace: boolean, dt: number): void {
    if ((this.tFalla -= dt) <= 0) { this.tFalla = 2.5 + Math.random() * 5; this.falla = Math.max(this.falla, e.neutro && e.k !== 'preso' ? 0 : 0.42); } this.falla = Math.max(0, this.falla - dt * 2.2);
    const k = Figura.sinFalla ? 0 : Math.max(this.falla, nace ? 1 - this.nace * 0.6 : 0, e.golpeado < 0.14 && !e.jefe && !e.neutro ? 0.55 : 0, e.k === 'preso' && e.abierto > 1.15 ? Math.min(1, (e.abierto - 1.15) * 2.2) : 0), u = this.mat.uniforms; u.uFalla.value = k > 0.05 ? k : 0;
    if (this.linea) { const c = this.linea.uniforms, n = Math.floor(U.uT.value * 12), a = Math.sin(n * 91.7) * 9; c.uCorre.value.set(k ? 0.022 * k * Math.sign(Math.sin(a)) : 0, k ? 0.008 * k * Math.cos(a) : 0); if (k > 0.05) c.uColor.value.setHex(n % 2 ? 0xff2e88 : 0x18d8f0); }
  }
  /** Cuánto de su cuerpo ya se forjó: así su sombra crece con él. */ get presencia(): number { return this.raiz.visible ? this.nace : 0; }
  /** Se parte en dos por el plano del tajo: esta figura queda como una mitad y devuelve la otra. */
  partir(n: { x: number; y: number; z: number }, c: { x: number; y: number; z: number }): Figura { const o = new Figura(this.k, this.elite, this.mundo, true); for (const l of [...this.lineas, ...this.tapadas]) l.removeFromParent(); for (const k in this.p) { const a = this.p[k], b = o.p[k]; b.position.copy(a.position); b.rotation.copy(a.rotation); b.scale.copy(a.scale); b.visible = a.visible; } o.raiz.position.copy(this.raiz.position); o.raiz.rotation.copy(this.raiz.rotation); for (const [f, s] of [[this, 1], [o, -1]] as const) { f.mat.uniforms.uAviso.value = 0; f.mat.uniforms.uGolpe.value = 0; f.mat.uniforms.uPlano.value = new Vector4(n.x * s, n.y * s, n.z * s, (n.x * c.x + n.y * c.y + n.z * c.z) * s); } return o; }
}
