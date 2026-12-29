// Dos maneras de estar en una partida con la misma cara: `Local` (el anfitrión, o jugando solo) y `Remoto` (invitado, con predicción).
// La vista solo usa: s, estado, yo (índice en s.js), pose(i), ev, avanza(dt, entrada) y manda(mensaje).
import { crea, mueve, h2, DT } from '../sim.js';
import { arma } from '../datos.js';
import { cierraE } from './anfitrion.js';
import { revela } from './foto.js';

const indice = (e, id) => { const i = e.asientos.findIndex(a => a.de === id); return i < 0 ? -1 : e.mapa[i]; };
export class Local {
  constructor(anf, id) { this.a = anf; this.id = id; this.n = 0; this.ev = []; this.p = { x: 0, y: 0, z: 0 }; this.estado = anf.estado(); anf.alCambio = () => { this.estado = anf.estado(); this.alEstado?.(); }; }
  get s() { return this.a.s; } get yo() { return indice(this.a, this.id); } get clave() { return this.a.clave; }
  manda(m) { this.a.recibe(this.id, m); }
  avanza(dt, entrada) { const g = this.a.gente.get(this.id); if (g) { g.cola.length = 0; g.ult = entrada; } this.a.tick(dt); this.ev = this.a.ev.splice(0); }
  pose(i) { const a = this.a.ant[i], j = this.a.s.js[i], k = this.a.acum / DT, l = Math.abs(j.x - a.x) + Math.abs(j.z - a.z) + Math.abs(j.y - a.y) > 4 || this.a.fase === 'fin' || this.a.fase === 'caida' ? 1 : k, p = this.p; p.x = a.x + (j.x - a.x) * l; p.y = a.y + (j.y - a.y) * l; p.z = a.z + (j.z - a.z) * l; return p; }
}
const ATRAS = 0.12; // los demás se ven un pelo en el pasado
export class Remoto {
  constructor(id, enviar) { Object.assign(this, { id, enviar, s: null, estado: null, clave: 0, yo: -1, ev: [], buf: [], reloj: 0, n: 0, pend: [], acum: 0, err: { x: 0, y: 0, z: 0 }, ant: { x: 0, y: 0, z: 0 }, p: { x: 0, y: 0, z: 0 }, llega: [], ping: 0 }); }
  manda(m) { this.enviar(m); }
  recibe(m) {
    if (m.t === 'f') { if (m.clave !== this.clave) { this.clave = m.clave; this.s = crea(m.op); this.buf.length = 0; this.pend.length = 0; this.reloj = 0; this.err = { x: 0, y: 0, z: 0 }; if (m.op.modo === 'pueblo') this.s.js.forEach((j, i) => { if (m.asientos[i].de == null && !m.asientos[i].blanco) { j.vivo = false; j.revive = 1e9; } }); } this.estado = m; this.yo = indice(m, this.id); m.asientos.forEach((a, i) => { const j = this.s.js[m.mapa[i]]; if (j.ids.join() !== a.mano.join()) { j.ids = a.mano; j.e = arma(a.mano, m.op.rumores ?? []); } }); this.alEstado?.(); }
    else if (m.t === 's' && this.s && m.c === this.clave) {
      const s = this.s, yo = s.js[this.yo], era = yo && { x: yo.x, y: yo.y, z: yo.z, v: yo.vivo }; revela(s, m); if (this.buf.length && m.T < this.buf.at(-1).T) this.buf.length = 0; this.buf.push({ T: m.T, j: m.j }); if (this.buf.length > 12) this.buf.shift();
      if (!this.reloj || Math.abs(this.reloj - m.T) > 0.4) this.reloj = m.T; else this.reloj += (m.T - this.reloj) * 0.1; this.llega.push(...m.e);
      const ack = m.a?.[this.id] ?? 0; while (this.pend.length && this.pend[0].n <= ack) { this.ping += ((performance.now() - this.pend[0].en) - this.ping) * 0.1; this.pend.shift(); }
      if (yo?.vivo && era) { for (const q of this.pend) this.predice(yo, q.i); const d = h2(era.x - yo.x, era.y - yo.y, era.z - yo.z); if (era.v && d < 4) { this.err.x += era.x - yo.x; this.err.y += era.y - yo.y; this.err.z += era.z - yo.z; this.ant.x += yo.x - era.x; this.ant.y += yo.y - era.y; this.ant.z += yo.z - era.z; } else { this.err = { x: 0, y: 0, z: 0 }; this.ant = { x: yo.x, y: yo.y, z: yo.z }; } }
    }
  }
  /** Mi cuerpo se mueve ya; el resto de la verdad llega del anfitrión. */
  predice(j, i) {
    const s = this.s, n = s.nubes, d = s.dobles, l = s.ev.length; if (!j.vivo || j.y < -6.4) return; s.nubes = []; s.dobles = []; mueve(s, j, i); s.nubes = n; s.dobles = d; s.ev.length = l; j.lazoT = -9;
    for (const k of ['rod', 'susto', 'golT', 'frio']) if (j[k] > 0) j[k] -= DT; if (j.atonta > 0) j.atonta -= DT;
  }
  avanza(dt, entrada) {
    this.ev = this.llega; this.llega = []; const s = this.s; if (!s) return; this.reloj += dt; const viva = this.estado.fase === 'pueblo' || this.estado.fase === 'juego';
    if (viva && !s.fin) { this.acum = Math.min(0.25, this.acum + dt); while (this.acum >= DT) { this.acum -= DT; const j = s.js[this.yo], q = { n: ++this.n, i: entrada, en: performance.now() }; this.enviar({ t: 'e', n: q.n, e: cierraE(entrada) }); if (j) { this.ant = { x: j.x, y: j.y, z: j.z }; this.pend.push(q); if (this.pend.length > 60) this.pend.shift(); this.predice(j, entrada); if (entrada.mira) j.mira = entrada.mira; } } for (const p of s.ps) { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; } for (const c of s.cosas) if (c.de < 0) { c.x += c.vx * dt; c.z += c.vz * dt; } }
    const f = Math.exp(-dt * 12); this.err.x *= f; this.err.y *= f; this.err.z *= f;
  }
  pose(i) {
    const p = this.p, j = this.s.js[i]; if (i === this.yo) { const k = Math.min(1, this.acum / DT), a = this.ant; p.x = a.x + (j.x - a.x) * k + this.err.x; p.y = a.y + (j.y - a.y) * k + this.err.y; p.z = a.z + (j.z - a.z) * k + this.err.z; return p; }
    const T = this.reloj - ATRAS, b = this.buf; for (let n = b.length - 1; n > 0; n--) if (b[n - 1].T <= T) { const A = b[n - 1].j[i], B = b[n].j[i], k = Math.max(0, Math.min(1.5, (T - b[n - 1].T) / (b[n].T - b[n - 1].T || 1))), l = Math.abs(A[0] - B[0]) + Math.abs(A[2] - B[2]) > 4 ? 1 : k; p.x = A[0] + (B[0] - A[0]) * l; p.y = A[1] + (B[1] - A[1]) * l; p.z = A[2] + (B[2] - A[2]) * l; return p; }
    p.x = j.x; p.y = j.y; p.z = j.z; return p;
  }
}
