// La cinemática de un definitivo, puesta en escena: el cuerpo entero de quien juega, sus estelas, el recinto y la cámara en tercera persona. Lee `Partida.cine`; nunca lo cambia.
import { AdditiveBlending, type BufferGeometry, Color, Group, Mesh, MeshBasicMaterial, type Object3D, type PerspectiveCamera, Quaternion, SkinnedMesh, Sphere, Vector3, IcosahedronGeometry, ConeGeometry } from 'three';
import type { Cine } from '../sim/cine.ts';
import { Pendulo, type ClaseId } from '../sim/clases.ts';
import { N } from '../sim/numeros.ts';
import type { Partida } from '../sim/partida.ts';
import { copia, mezcla, v3, type V3 } from '../sim/vec.ts';
import { Veladora } from '../sim/veladora.ts';
import { actuar, planta } from './actuacion.ts';
import { Heroico } from './companero.ts';
import { COLOR } from './efectos.ts';
import { HEROES } from './heroes.ts';
import { Esqueleto } from './huesos.ts';
import { P } from './paleta.ts';
import { Planos, estorba } from './planos.ts';
import { Rueda, Telar } from './recintos.ts';

const lim = (x: number): number => Math.max(0, Math.min(1, x)), suave = (x: number): number => { x = lim(x); return x * x * (3 - 2 * x); };
/** Silueta que queda donde estuvo el cuerpo. */
class Eco { m: SkinnedMesh; h: Esqueleto; mat: MeshBasicMaterial; t = 9; raiz = new Group(); constructor(c: ClaseId, g: BufferGeometry) { this.h = new Esqueleto(c); this.mat = new MeshBasicMaterial({ color: new Color(COLOR[c]).multiplyScalar(1.4), transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending }); this.m = new SkinnedMesh(g, this.mat); this.m.bind(this.h.esqueleto, this.m.matrixWorld.clone().identity()); this.m.boundingSphere = new Sphere(new Vector3(0, 1.1, 0), 3); this.raiz.add(this.h.b.cadera, this.m); this.raiz.visible = false; } }

export class Cinema {
  raiz = new Group(); /** Mientras dura, lo que se ve es esto y no la primera persona. */ on = false; /** El mundo queda tapado por completo. */ tapa = false; /** Cuánto se apaga la sala, de 0 a 1. */ apaga = 0; /** Rayas de velocidad. */ rapido = 0;
  private c: ClaseId; private cuerpo: Heroico; private ecos: Eco[] = []; private ie = 0; private telar: Telar | null = null; private rueda: Rueda | null = null; private planos = new Planos(); private fuego: Group; private vuelta = 0; private falta = 0; private antes: Cine | null = null; private q0 = new Quaternion(); private v = new Vector3(); private ultimaF = ''; private ultimaI = -1;
  constructor(c: ClaseId) {
    this.c = c; this.cuerpo = new Heroico(c); this.raiz.add(this.cuerpo.raiz); if (c === 'hilandera') this.raiz.add((this.telar = new Telar()).raiz); if (c === 'veladora') this.raiz.add((this.rueda = new Rueda()).raiz);
    if (c === 'cazador') { const g = HEROES[c].cuerpo(); for (let i = 0; i < 6; i++) { const e = new Eco(c, g); this.ecos.push(e); this.raiz.add(e.raiz); } }
    this.fuego = new Group(); const llama = (h: number, k: number, r: number, l: number): Mesh => { const m = new Mesh(new ConeGeometry(r, l, 9, 1, true).translate(0, -l / 2, 0).rotateX(Math.PI), new MeshBasicMaterial({ color: new Color(h).multiplyScalar(k), transparent: true, blending: AdditiveBlending, depthWrite: false })); m.rotation.x = Math.PI; return m; }; this.fuego.add(llama(P.peligro, 1.6, 0.42, 2.6), llama(P.solCima, 2.2, 0.24, 1.6), new Mesh(new IcosahedronGeometry(0.3, 1), new MeshBasicMaterial({ color: new Color(P.solCima).multiplyScalar(2.4) }))); this.fuego.visible = false; this.raiz.add(this.fuego); this.cuerpo.raiz.visible = false;
  }
  /** Lo que se le muestra a la placa antes de jugar, para que nada se compile en plena escena. */ get todo(): Object3D { return this.raiz; }
  private lugar(c: Cine, g: Partida, antes: V3, alfa: number): V3 { if (c.f === 'corta') { const k = suave(c.t / 0.085); return mezcla(c.de, c.a, k); } const j = g.jugador.pos; return Math.hypot(j.x - antes.x, j.y - antes.y, j.z - antes.z) > 2 ? copia(j) : mezcla(antes, j, alfa); }
  /** Antes de la escena: si la carga de WICKED está llena, se ve hasta dónde va a llegar. */
  espera(g: Partida, dt: number): void { if (this.on) this.cierra(); const w = g.clase; if (this.rueda && w instanceof Veladora) this.rueda.avisar(g, N.vela.sala, dt, g.estilo.carga >= 1 && !g.fin && g.rivales.length > 0); }
  private cierra(): void { this.on = false; this.antes = null; this.tapa = false; this.apaga = this.rapido = 0; this.cuerpo.raiz.visible = this.fuego.visible = false; this.telar?.esconde(); this.rueda?.esconde(); this.planos.olvida(); for (const e of this.ecos) { e.t = 9; e.raiz.visible = false; } }
  /** Coloca todo y mueve la cámara, que ya viene puesta en primera persona: hacia ahí vuelve al final. `tiembla`: sacudida, ya medida según las opciones. */
  filmar(g: Partida, c: Cine, cam: PerspectiveCamera, dt: number, antes: V3, alfa: number, tiembla: number, calma: boolean, paso: number): void {
    const nuevo = this.antes !== c; this.on = true; this.antes = c; const detenido = g.congelado > 0 || c.pausa > 0, d = detenido ? 0 : dt, u = c.t / c.T, o = this.lugar(c, g, antes, alfa), R = this.cuerpo.raiz, vuela = c.f === 'vuela'; if (nuevo) { this.vuelta = c.yaw; this.falta = 0; }
    // el cuerpo salta de dibujo en dibujo, como todos; el lugar se desliza
    const pr = Math.atan2(c.dir.x, c.dir.z), da = Math.atan2(Math.sin(pr - this.vuelta), Math.cos(pr - this.vuelta)); this.vuelta += da * (c.f === 'corta' || nuevo ? 1 : 1 - Math.exp(-dt * 14)); R.visible = true; R.position.set(o.x, o.y, o.z); R.rotation.set(vuela ? -Math.asin(Math.max(-1, Math.min(1, c.dir.y))) : 0, c.c === 'pendulo' || c.c === 'cazador' || vuela ? this.vuelta : c.yaw, 0, 'YXZ');
    this.falta -= d; const cambio = `${c.f}${c.i}` !== `${this.ultimaF}${this.ultimaI}`; if (cambio) { this.ultimaF = c.f; this.ultimaI = c.i; } if (nuevo || cambio || this.falta <= 0) { this.falta = paso; const p = actuar(c.c, c.f, u, c.total, c.i); if (p) this.cuerpo.actua(p, planta(c.c, c.f), o.y); }
    this.estelas(c, d, cambio); const F = this.fuego; F.visible = vuela || (c.f === 'enciende' && u > 0.35); if (F.visible) { const k = vuela ? 1 : lim((u - 0.35) / 0.65) * 0.6, e = k * (0.85 + 0.3 * Math.random()); if (vuela) { F.position.set(o.x - c.dir.x * 1, o.y + 1 - c.dir.y * 1, o.z - c.dir.z * 1); F.quaternion.setFromUnitVectors(this.v.set(0, 1, 0), new Vector3(-c.dir.x, -c.dir.y, -c.dir.z)); } else { F.position.set(o.x - Math.sin(c.yaw) * 0.4, o.y + 0.75, o.z - Math.cos(c.yaw) * 0.4); F.quaternion.setFromUnitVectors(this.v.set(0, 1, 0), new Vector3(-Math.sin(c.yaw), -0.5, -Math.cos(c.yaw)).normalize()); } F.scale.set(e, e * (1 + 0.3 * Math.random()), e); }
    const fp = { p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov }, pl = this.planos.paso(g, c, o, detenido ? 0 : dt, nuevo); R.updateMatrixWorld(true);
    if (this.telar) { const b = this.cuerpo.huesos.b, mano = (h: 'manoD' | 'manoI'): V3 => { b[h].getWorldPosition(this.v); return v3(this.v.x, this.v.y, this.v.z); }; this.telar.paso(g, c, [mano('manoD'), mano('manoI')], pl.p); this.tapa = this.telar.tapa; } if (this.rueda) { this.rueda.paso(g, c, pl.p); this.apaga = this.rueda.apaga(c, detenido); } else this.apaga = c.pego ? 0 : c.f === 'prepara' ? 0.35 * suave(u * 1.6) : this.telar && c.f === 'cierra' ? 0.35 : c.c === 'cazador' ? 0.35 : 0;
    this.rapido = calma ? 0 : c.f === 'corta' ? 0.95 : vuela ? 1 : c.f === 'caza' ? 0.6 : c.f === 'vuelve' ? 0.5 : 0;
    // en el último tramo la cámara entra en la cabeza
    const ult = c.f === 'sale' || c.f === 'rebota', k = ult ? suave((u - (c.f === 'rebota' ? 0.45 : 0.25)) / (c.f === 'rebota' ? 0.55 : 0.75)) : 0, punch = detenido && c.pego && !calma ? 0.86 : 1; cam.position.set(pl.p.x, pl.p.y, pl.p.z); cam.up.set(0, 1, 0); cam.lookAt(pl.m.x, pl.m.y, pl.m.z); const t = tiembla * tiembla, w = performance.now() / 1000; cam.rotateZ((calma ? 0 : pl.roll) + Math.sin(w * 47) * t * 0.02); cam.translateX(Math.sin(w * 61) * t * 0.09); cam.translateY(Math.cos(w * 53) * t * 0.09);
    if (k > 0) { this.q0.copy(cam.quaternion); cam.position.lerp(fp.p, k); cam.quaternion.slerpQuaternions(this.q0, fp.q, k); } cam.fov = (pl.fov * punch) * (1 - k) + fp.fov * k; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); R.visible = Math.hypot(cam.position.x - o.x, cam.position.z - o.z) > 0.85 || Math.abs(cam.position.y - o.y - 1) > 2.2;
  }
  /** A quiénes hay que correr de la toma: los que pelean encima taparían cada primer plano. */
  estorban(g: Partida, cam: V3): number[] { const c = g.cine; if (!this.on || !c) return []; const s = g.clase instanceof Pendulo && (c.f === 'caza' || c.f === 'vuelve') ? g.clase.disco.pos : v3(this.cuerpo.raiz.position.x, this.cuerpo.raiz.position.y + 1.1, this.cuerpo.raiz.position.z); return g.enemigos.filter((e) => estorba(cam, s, e.centro, e.jefe ? e.radio * 0.5 : e.radio + 0.5)).map((e) => e.id); }
  private estelas(c: Cine, dt: number, cambio: boolean): void {
    if (!this.ecos.length) return; const R = this.cuerpo.raiz, deja = (p: V3, op = 0.75): void => { const e = this.ecos[this.ie++ % this.ecos.length]; e.t = 0; e.raiz.visible = true; e.raiz.position.set(p.x, p.y, p.z); e.raiz.rotation.copy(R.rotation); const a = actuar(c.c, c.f, 0.5, c.total, c.i); if (a) e.h.poner(a, planta(c.c, c.f)); e.mat.opacity = op; };
    if (c.f === 'corta' && cambio) for (const k of [0.15, 0.45, 0.75]) deja(mezcla(c.de, c.a, k));
    for (const e of this.ecos) { e.t += dt; const k = 1 - e.t / 0.42; e.raiz.visible = k > 0; e.mat.opacity = Math.min(e.mat.opacity, 0.75 * k); }
  }
  liberar(): void { this.raiz.removeFromParent(); this.cuerpo.soltar(); this.raiz.traverse((x) => { if (x instanceof Mesh) { x.geometry.dispose(); for (const m of Array.isArray(x.material) ? x.material : [x.material]) m.dispose(); } }); for (const e of this.ecos) e.h.esqueleto.dispose(); }
}
