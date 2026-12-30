// ROOM SERVICE por dentro: pasear entre las maquetas, entrar a una sala en tamaño real, volar, cambiarle la variante y dejar notas clavadas en el lugar.
// Las notas se guardan en este navegador y se copian todas juntas, con el código de la sala y las coordenadas, para poder hablar de un punto exacto.
import { Group, Mesh, MeshBasicMaterial, OctahedronGeometry } from 'three';
import type { Mando } from './entrada.ts';
import { NOMBRE_REGION, NOMBRE_SALA } from './historia.ts';
import type { Vista } from './render/escena.ts';
import { Museo3D } from './render/museo3d.ts';
import { tramoEn } from './sim/castillo.ts';
import type { ClaseId } from './sim/clases.ts';
import { ANTENAS, CATALOGO, CORRIDA, HOMENAJE, PASO_LAB, edificio, sola, type Exhibida, type Puesta } from './sim/museo.ts';
import { Partida } from './sim/partida.ts';
import type { Region } from './sim/obra.ts';
import { copia, dist, lim, v3, type V3 } from './sim/vec.ts';
import { icono } from './ui/iconos.ts';

export interface Nota { sala: string; region: Region; giro: boolean; espejo: boolean; x: number; y: number; z: number; yaw: number; texto: string }
const LLAVE = 'daybreakers-notas';
interface Manos { poner: (p: Partida) => void; colocar: (p: V3, yaw: number, pitch?: number) => void; partida: () => Partida; clase: () => ClaseId; vista: Vista; mando: Mando; tapar: (f: () => void) => void; /** Cruzó el portal del laboratorio. */ lab: () => void; suena: (fuerte: boolean) => void }
const limpio = (s: string): string => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** Las notas se ven como estrellas, todas con la misma pieza. */ const ESTRELLA = new OctahedronGeometry(0.34), DORADA = new MeshBasicMaterial({ color: 0xffd23c });
export class Museo {
  private m: Manos; private maquetas: Museo3D | null = null; private marcas = new Group(); private el = document.createElement('div'); sala: Exhibida | null = null; private v: { region: Region; giro: boolean; espejo: boolean } = { region: 'fragua', giro: false, espejo: false };
  /** Volando no hay cuerpo ni gravedad: se atraviesa todo. */ vuela = false; private impulso = 0; /** Escribiendo una nota, las teclas son letras. */ escribe = false; private mira: Puesta | null = null; private vuelta: { p: V3; yaw: number } | null = null; notas: Nota[] = []; /** Lo que se estaba escribiendo cuando algo cortó la nota: vuelve en la siguiente. */ private borrador = ''; private dicho = ''; private aviso = 0;
  /** El homenaje de arriba de la puerta: qué antenas van, cuánto queda, si ya transmite y cuántas veces lo saludaron. */ private prendidas = new Set<number>(); private queda = 0; private aire = false; private saludos = 0; private yendo = false; private cerca = false;
  private transmitir(dt: number): void {
    const H = this.maquetas?.homenaje; if (!H) return; const g = this.m.partida(), j = g.jugador, c = j.centro; H.cuadro(dt, this.prendidas, this.aire);
    if (!this.aire) { ANTENAS.forEach((a, i) => { if (!this.prendidas.has(i) && dist(a, c) < 1.9 && !this.vuela) { if (!this.prendidas.size) this.queda = CORRIDA; this.prendidas.add(i); this.m.suena(true); this.decir(this.prendidas.size < 3 ? `Antena ${this.prendidas.size} de 3 · ${Math.ceil(this.queda)} s` : '¡AL AIRE!'); } }); if (this.prendidas.size === 3) { this.aire = true; g.ev('parry', { perfecto: true, p: v3(HOMENAJE.x, HOMENAJE.y + 1.6, HOMENAJE.z) }); this.decir('byRoxter está al aire. Fue la primera persona que transmitió este juego en vivo.', 5); } else if (this.prendidas.size && (this.queda -= dt) <= 0) { this.prendidas.clear(); this.decir('Se cortó la señal: las tres antenas, en una sola corrida'); } }
    const l = dist(c, v3(HOMENAJE.x, HOMENAJE.y + 1, HOMENAJE.z)) < 3.4; if (l !== this.cerca) { this.cerca = l; if (l && !this.aire) this.decir('Sin señal. Hay tres antenas para prender'); }
  }
  /** Un golpe o una patada al lado del muñeco. */
  saludar(): void { if (!this.cerca || !this.aire || !this.maquetas) return; const l = ['¡Buenas, chat!', '¡Clip, clip, clip!', '«¿+30 % de qué?»', '¡Gracias por la primera partida!']; this.maquetas.homenaje.saludar(); this.m.suena(true); this.decir(l[this.saludos++ % l.length]); const g = this.m.partida(); g.ev('libera', { p: v3(HOMENAJE.x, HOMENAJE.y + 1.6, HOMENAJE.z), id: this.saludos, mundo: 'alba', quedan: 1 }); }
  constructor(m: Manos) {
    this.m = m; try { const l: unknown = JSON.parse(localStorage.getItem(LLAVE) ?? '[]'); if (Array.isArray(l)) this.notas = l.filter((n): n is Nota => !!n && typeof n.texto === 'string' && CATALOGO.some((s) => s.id === n.sala) && [n.x, n.y, n.z, n.yaw].every(Number.isFinite)); } catch { /* sin notas guardadas */ }
    this.el.id = 'museo'; document.body.append(this.el); this.el.innerHTML = '<div class="ficha"></div><div class="teclas"></div><form class="nota" hidden><input maxlength="280" placeholder="Qué cambiarías acá" autocomplete="off"><small>⏎ guardar · Esc cancelar</small></form>';
    const f = this.el.querySelector<HTMLFormElement>('.nota')!, i = f.querySelector('input')!; f.onsubmit = (e) => { e.preventDefault(); this.guardar(i.value.trim()); }; i.onkeyup = (e) => { e.stopPropagation(); }; i.onblur = () => { setTimeout(() => { if (this.escribe && document.hasFocus()) i.focus(); }, 0); };
  }
  private partida(k: ReturnType<typeof sola>): void { const p = new Partida({ semilla: k.semilla || 1, clase: this.m.clase(), castillo: k, conEnemigos: false, paseo: true }); p.conReloj = false; for (const a of p.lev.altares) a.usado = true; this.m.poner(p); this.m.vista.vitrina(null); this.marcas.removeFromParent(); this.marcas = new Group(); }
  /** El edificio, parado donde se lo dejó. */
  hall(): void {
    this.sala = null; this.vuela = false; this.partida(edificio()); this.maquetas = new Museo3D(this.m.partida().castillo); this.m.vista.escena.add(this.maquetas.raiz); if (this.vuelta) this.m.colocar(this.vuelta.p, this.vuelta.yaw); this.pintar();
  }
  visitar(s: Exhibida, v: { region: Region; giro: boolean; espejo: boolean } = { region: s.regiones[0], giro: false, espejo: false }): void {
    if (!this.sala) this.vuelta = { p: copia(this.m.partida().jugador.pos), yaw: this.m.mando.yaw }; this.maquetas?.liberar(); this.maquetas = null; this.sala = s; this.v = v; this.vuela = false; this.partida(sola(s.id, v.region, v.giro, v.espejo)); this.clavar(); this.pintar();
  }
  cerrar(): void { this.maquetas?.liberar(); this.maquetas = null; this.marcas.removeFromParent(); this.el.remove(); }
  /** La sala que está adelante, a mano. */
  private apunta(): Puesta | null { const p = this.m.partida().jugador.pos, y = this.m.mando.yaw, l = (this.maquetas?.lugares ?? []).map((q) => { const dx = q.p.x - p.x, dz = q.p.z - p.z, d = Math.hypot(dx, dz); return { q, d, c: (dx * Math.sin(y) + dz * Math.cos(y)) / (d || 1) }; }).filter((o) => o.d < 10.5 && o.c > 0.62).sort((a, b) => a.d / a.c - b.d / b.c); return l[0]?.q ?? null; }
  tecla(e: KeyboardEvent): boolean {
    if (this.escribe) { const i = this.el.querySelector('input')!; e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); this.guardar(''); } else if (e.target !== i) { if (e.key === 'Enter') { e.preventDefault(); this.guardar(i.value.trim()); } else i.focus(); } return true; } /* manda la nota, esté donde esté el foco */ const s = this.sala, va = (f: () => void): boolean => { e.preventDefault(); e.stopPropagation(); if (!e.repeat) f(); return true; }, cambia = (x: Partial<Museo['v']>): void => { const j = copia(this.m.partida().jugador.pos), y = this.m.mando.yaw, w = this.m.mando.pitch, fl = this.vuela; this.visitar(s!, { ...this.v, ...x }); if (fl && !('espejo' in x) && !('giro' in x)) { this.vuela = true; this.m.colocar(j, y, w); } this.pintar(); };
    switch (e.code) {
      case 'Enter': return va(() => { if (s) this.m.tapar(() => { this.hall(); }); else if (this.mira) { const q = this.mira.sala; this.m.tapar(() => { this.visitar(q); }); } });
      case 'KeyT': return va(() => { this.volar(!this.vuela); });
      case 'KeyR': return s && s.regiones.length > 1 ? va(() => { cambia({ region: s.regiones[(s.regiones.indexOf(this.v.region) + 1) % s.regiones.length] }); }) : false;
      case 'KeyG': return s?.gira ? va(() => { cambia({ giro: !this.v.giro }); }) : false; case 'KeyX': return s ? va(() => { cambia({ espejo: !this.v.espejo }); }) : false;
      case 'ArrowLeft': case 'ArrowRight': return s ? va(() => { const i = CATALOGO.indexOf(s), n = CATALOGO.length; this.m.tapar(() => { this.visitar(CATALOGO[(i + (e.code === 'ArrowRight' ? 1 : n - 1)) % n]); }); }) : false;
      case 'KeyN': return s ? va(() => { this.escribe = true; this.m.mando.callar(); const f = this.el.querySelector<HTMLFormElement>('.nota')!, i = f.querySelector('input')!; f.hidden = false; i.value = this.borrador; i.focus(); }) : false;
      default: return false;
    }
  }
  private guardar(t: string): void { if (t && this.sala) { const p = this.m.partida().jugador.pos, r = (n: number): number => Math.round(n * 10) / 10; this.notas.push({ sala: this.sala.id, ...this.v, x: r(p.x), y: r(p.y), z: r(p.z), yaw: r((this.m.mando.yaw * 180) / Math.PI), texto: t }); this.anotar(); this.clavar(); this.decir('Nota guardada'); } this.borrador = ''; this.cerrarNota(); this.m.mando.tomar(); this.pintar(); }
  private cerrarNota(): void { this.escribe = false; const f = this.el.querySelector<HTMLFormElement>('.nota')!; f.querySelector('input')!.blur(); f.hidden = true; }
  /** Algo cortó la nota sin pasar por el teclado: el navegador se quedó con el Escape, o se perdió el ratón. Lo escrito no se pierde. */
  dejar(): void { if (!this.escribe) return; this.borrador = this.el.querySelector<HTMLInputElement>('.nota input')!.value; this.cerrarNota(); }
  private anotar(): void { try { localStorage.setItem(LLAVE, JSON.stringify(this.notas)); } catch { /* sin lugar donde guardar */ } }
  borrar(i: number): void { this.notas.splice(i, 1); this.anotar(); this.clavar(); this.pintar(); }
  /** Todas las notas en texto, listas para pegar en un mensaje. */
  texto(): string { return this.notas.map((n) => { const s = CATALOGO.find((q) => q.id === n.sala)!; return `${s.codigo} ${NOMBRE_SALA[s.id]} (${s.id}, ${n.region}${n.giro ? ', giro' : ''}${n.espejo ? ', espejo' : ''}) en ${n.x}, ${n.y}, ${n.z} mirando ${n.yaw}°: ${n.texto}`; }).join('\n'); }
  private aca(): Nota[] { return this.notas.filter((n) => n.sala === this.sala?.id && n.region === this.v.region && n.giro === this.v.giro && n.espejo === this.v.espejo); }
  /** Las notas de esta variante, como estrellas en el lugar donde se escribieron. */
  private clavar(): void { this.marcas.clear(); for (const n of this.aca()) { const o = new Mesh(ESTRELLA, DORADA); o.position.set(n.x, n.y + 1.5, n.z); this.marcas.add(o); } this.m.vista.escena.add(this.marcas); }
  decir(t: string, s = 2): void { this.dicho = t; this.aviso = s; this.pintar(); }
  private volar(si: boolean): void { const g = this.m.partida(), j = g.jugador; this.vuela = si; this.impulso = 0; j.lanzar(v3()); j.riel = null; if (!si && !g.mundo.rayo(v3(j.pos.x, j.pos.y + 1, j.pos.z), v3(0, -1, 0), 60)) { const [a, b] = g.lev.rutas[g.tramo][0]; this.m.colocar(v3(a.p.x, a.p.y + 0.05, a.p.z), Math.atan2(b.p.x - a.p.x, b.p.z - a.p.z)); } this.pintar(); }
  /** Un paso de vuelo: cuanto más se sostiene, más corre. */
  pasoLibre(dt: number): void {
    const e = this.m.mando.leer(), g = this.m.partida(), j = g.jugador, y = e.yaw, c = Math.cos(e.pitch), f = v3(Math.sin(y) * c, Math.sin(e.pitch), Math.cos(y) * c), r = v3(-Math.cos(y), 0, Math.sin(y)), va = e.mx || e.mz || e.salto || e.slide; this.impulso = va ? Math.min(1, this.impulso + dt * 0.5) : 0; const s = (9 + 42 * this.impulso) * dt; j.yaw = y; j.pitch = e.pitch; j.vel = v3();
    j.pos = v3(j.pos.x + (f.x * e.mz + r.x * e.mx) * s, j.pos.y + (f.y * e.mz + Number(e.salto) - Number(e.slide)) * s, j.pos.z + (f.z * e.mz + r.z * e.mx) * s); const v = g.castillo.tramos[0].vols[0]; j.pos.x = lim(j.pos.x, v.min.x - 220, v.max.x + 220); j.pos.y = lim(j.pos.y, v.min.y - 120, v.max.y + 160); j.pos.z = lim(j.pos.z, v.min.z - 220, v.max.z + 220); const t = tramoEn(g.castillo, j.pos, g.tramo); if (t >= 0 && t !== g.tramo) { g.tramo = t; g.cerca(); }
  }
  /** Una vez por cuadro: termina maquetas, gira las estrellas y refresca la ficha. */
  cuadro(dt: number): void {
    const g = this.m.partida(); this.maquetas?.labra(g.jugador.pos); this.transmitir(dt); if (!this.sala && !this.yendo && !this.vuela && Math.abs(g.jugador.pos.x - PASO_LAB.x) < 2.6 && g.jugador.pos.z < PASO_LAB.z + 0.7 && g.jugador.pos.y < 4) { this.yendo = true; this.m.lab(); } for (const o of this.marcas.children) o.rotation.y += dt * 2; if (this.aviso > 0) { this.aviso -= dt; if (this.aviso <= 0) { this.dicho = ''; this.pintar(); } }
    const m = this.sala ? null : this.apunta(); if (m !== this.mira) { this.mira = m; this.pintar(); } else if (this.sala) this.lugar();
  }
  private lugar(): void { const e = this.el.querySelector('.lugar'); if (!e) return; const p = this.m.partida().jugador.pos; e.textContent = `${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`; }
  private pintar(): void {
    const s = this.sala ?? this.mira?.sala ?? null, k = (t: string, d: string): string => `<span><kbd>${t}</kbd>${d}</span>`, f = this.el.querySelector('.ficha')!, n = s ? this.notas.filter((q) => q.sala === s.id).length : 0; this.el.classList.toggle('adentro', !!this.sala);
    f.innerHTML = this.dicho ? `<b>${this.dicho}</b>` : s ? `<small>${s.codigo}${this.sala ? ` · ${CATALOGO.indexOf(s) + 1} de ${CATALOGO.length}` : ''}</small><b>${NOMBRE_SALA[s.id]}</b><p>${this.sala ? `${NOMBRE_REGION[this.v.region]}${s.gira ? ` · ${this.v.giro ? 'dobla al otro lado' : 'dobla'}` : ''}${this.v.espejo ? ' · en espejo' : ''}` : s.regiones.length > 2 ? 'Sale en cualquier región' : s.regiones.map((r) => NOMBRE_REGION[r]).join(' y ')}</p>${this.sala ? '<p class="lugar"></p>' : ''}${n ? `<p class="hay">${icono('libro')}${n} ${n === 1 ? 'nota' : 'notas'}</p>` : ''}${this.sala ? this.aca().map((q) => `<p class="dice">${limpio(q.texto)}</p>`).join('') : ''}` : ''; f.classList.toggle('nada', !s && !this.dicho);
    this.el.querySelector('.teclas')!.innerHTML = this.sala ? `${k('⏎', 'volver')}${k('T', this.vuela ? 'caminar' : 'volar')}${k('N', 'nota')}${this.sala.regiones.length > 1 ? k('R', 'región') : ''}${this.sala.gira ? k('G', 'giro') : ''}${k('X', 'espejo')}${k('← →', 'otra sala')}` : `${this.mira ? k('⏎', 'entrar') : ''}${k('T', this.vuela ? 'caminar' : 'volar')}`; this.lugar();
  }
}
