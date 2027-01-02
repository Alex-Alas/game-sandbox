// El que manda: corre la simulación, lleva el cuento y reparte fotos. Puro (sin DOM ni red): `manda(id | null, mensaje)` es la única salida.
// Jugar solo es lo mismo con un único invitado, vos. Los asientos sin persona los juega un bot, también cuando alguien se desconecta.
import { vestido, alAzar } from '../ropa.js';
import { crea, paso, pon, chispa, h2, DT } from '../sim.js';
import { ARENAS } from '../arenas.js';
import { arma, CUENTEROS, PRETEXTOS } from '../datos.js';
import { abre, capitulo, cierra, dice, reglas, reparte, anota, premio } from '../cuento.js';
import { foto } from './foto.js';

export const CUPO = 4, FRASES = 8, BLANCOS = 4;
const num = (v, m = 1) => Number.isFinite(v) ? Math.max(-m, Math.min(m, v)) : 0, corto = (t, n) => String(t ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
const CAIDAS = ['duelo', 'mina']; // se ganan a dos caídas
const SEG = { caida: 2, anuncio: 4.5, fin: 3, pretextos: 25, final: 1e9 };

export class Anfitrion {
  constructor({ semilla = 1, manda = () => {}, alSoltar = () => {} } = {}) {
    Object.assign(this, { semilla, manda, alSoltar, gente: new Map(), clave: 0, acum: 0, n: 0, ev: [], ant: [], pausa: false, reglas: reglas(), c: null, suelta: false, elige: {}, elegido: {}, extra: {}, botEn: {}, dueno: null, pend: [] });
    this.aPueblo();
  }
  // ── quién está
  entra(id, d = {}) {
    const ya = this.gente.get(id), g = ya ?? { id, cola: [], ult: null, n: 0, prueba: [] };
    Object.assign(g, { conectado: true, se: 0, nombre: corto(d.nombre, 14) || g.nombre || 'Fulano', cuentero: CUENTEROS.some(c => c.id === d.cuentero) ? d.cuentero : g.cuentero ?? CUENTEROS[id % CUENTEROS.length].id, ropa: d.ropa === undefined ? g.ropa ?? {} : vestido(d.ropa) }); g.cola.length = 0; this.gente.set(id, g); this.dueno ??= id;
    if (!this.asientos.some(a => a.de === id)) this.sienta(id); this.cuenta(); return g;
  }
  sienta(id) {
    const g = this.gente.get(id); if (!g) return;
    if (this.fase === 'pueblo') { const i = this.asientos.findIndex(a => a.de == null && !a.blanco); if (i < 0) return; Object.assign(this.asientos[i], { de: id, nombre: g.nombre, cuentero: g.cuentero, ropa: g.ropa, mano: g.prueba }); const j = this.s.js[i]; j.ids = g.prueba; j.e = arma(g.prueba); pon(this.s, j); j.y = 14; this.ant[i] = { x: j.x, y: j.y, z: j.z }; }
    else { const hum = {}; for (const a of this.asientos) if (a.de != null) hum[a.eq] = (hum[a.eq] ?? 0) + 1; const a = this.asientos.filter(a => a.de == null).sort((a, b) => (hum[a.eq] ?? 0) - (hum[b.eq] ?? 0))[0]; if (a) Object.assign(a, { de: id, nombre: g.nombre, cuentero: g.cuentero, ropa: g.ropa }); }
  }
  sale(id, ya = false) {
    const g = this.gente.get(id); if (!g) return; g.conectado = false; g.se = 0; g.cola.length = 0; g.ult = null;
    if (ya || this.fase === 'pueblo') { const a = this.asientos.find(a => a.de === id), i = this.asientos.indexOf(a); if (a && this.fase === 'pueblo') { a.de = null; this.saca(i); } else if (a) Object.assign(a, { de: null, nombre: a.nombre }); if (ya) this.gente.delete(id); } this.cuenta();
  }
  saca(i) { const j = this.s.js[i]; if (j.lleva) { j.lleva.de = -1; j.lleva = null; } j.vivo = false; j.revive = 1e9; }
  // ── fases
  aPueblo() {
    this.fase = 'pueblo'; this.T = 1e9; this.c = null; this.suelta = false; this.clave++;
    this.asientos = [...Array.from({ length: CUPO }, (_, i) => ({ eq: i, de: null, nombre: '', cuentero: 'chepito', mano: [] })), ...Array.from({ length: BLANCOS }, () => ({ eq: 4, de: null, blanco: true, nombre: '', cuentero: 'chepito', mano: [] }))];
    this.mapa = this.asientos.map((_, i) => i); this.op = { modo: 'pueblo', semilla: this.semilla++, bandos: [[[]], [[]], [[]], [[]], Array.from({ length: BLANCOS }, () => [])] }; this.nueva();
    this.asientos.forEach((a, i) => { if (!a.blanco) this.saca(i); }); for (const g of this.gente.values()) if (g.conectado) this.sienta(g.id); this.cuenta();
  }
  empieza(r, suelta = false) {
    const hum = [...this.gente.values()].filter(x => x.conectado), g = this.reglas = reparte(reglas(r), hum.length), n = g.modo === 'todos' ? 4 : g.porBando * 2; this.suelta = suelta; const eqs = Array.from({ length: n }, (_, i) => g.modo === 'todos' ? i : i % 2);
    const libres = CUENTEROS.map(c => c.id).filter(id => !hum.some(h => h.cuentero === id)); let q = this.semilla * 5; const saca = () => libres.length ? libres.splice(q++ * 7 % libres.length, 1)[0] : CUENTEROS[q++ % CUENTEROS.length].id;
    this.asientos = eqs.map((eq, i) => { const h = hum[i], c = h?.cuentero ?? saca(); return { eq, de: h?.id ?? null, nombre: h?.nombre ?? CUENTEROS.find(x => x.id === c).nombre.replace('Licenciado ', '').split(' ')[0], cuentero: c, ropa: h?.ropa ?? alAzar(this.semilla * 31 + i), mano: [] }; });
    this.c = abre({ semilla: this.semilla++, reglas: g, asientos: this.asientos }); if (suelta && g.modo === 'bandos') for (const [i, a] of this.asientos.entries()) if (a.de != null) this.c.mano[i] = [...(this.gente.get(a.de)?.prueba ?? [])]; this.sigue();
  }
  sigue() { this.caidas = this.c.marca.map(() => 0); const k = capitulo(this.c); this.op = k.op; this.mapa = k.asiento; this.final = k.final; this.asientos.forEach((a, i) => { a.mano = this.c.mano[i]; }); this.clave++; this.nueva(); this.pasa('anuncio'); }
  nueva() { this.s = crea(this.op); this.ant = this.s.js.map(j => ({ x: j.x, y: j.y, z: j.z })); this.acum = 0; this.pend.length = 0; for (const g of this.gente.values()) { g.cola.length = 0; g.ult = null; } }
  pasa(f) { this.fase = f; this.T = SEG[f] ?? 1e9; this.cuenta(); }
  /** Todo lo que hay que saber para dibujar la fase. La foto lleva el resto. */
  estado() { const c = this.c; return { t: 'f', fase: this.fase, T: Math.min(this.T, 999), clave: this.clave, op: this.op, mapa: this.mapa, asientos: this.asientos, gente: [...this.gente.values()].map(g => ({ id: g.id, nombre: g.nombre, cuentero: g.cuentero, on: g.conectado })), dueno: this.dueno, reglas: this.reglas, suelta: this.suelta, cap: c?.cap ?? 0, final: !!this.final, marca: c?.marca ?? [], gana: this.s.fin?.gana ?? null, caidas: this.caidas ?? [], elige: this.elige, elegido: this.elegido, extra: this.extra, carteles: this.fase !== 'pueblo' && !this.suelta ? c?.cartel ?? [] : [], famosos: c?.famosos ?? [], historia: this.fase === 'final' ? c.historia : [], pausa: this.pausa }; }
  cuenta() { this.alCambio?.(); this.manda(null, this.estado()); }
  // ── lo que piden
  recibe(id, m) {
    const g = this.gente.get(id); if (m?.t === 'yo') { this.entra(id, m); const a = this.asientos.find(a => a.de === id); if (a) Object.assign(a, { nombre: this.gente.get(id).nombre, cuentero: this.gente.get(id).cuentero, ropa: this.gente.get(id).ropa }); this.cuenta(); return; }
    if (!g || !m) return; const mio = id === this.dueno, i = this.asientos.findIndex(a => a.de === id), j = i < 0 ? null : this.s.js[this.mapa[i]];
    if (m.t === 'e') { const q = m.e; if (!Array.isArray(q) || !Number.isFinite(m.n) || m.n <= (g.cola.at(-1)?.n ?? g.n)) return; g.cola.push({ n: m.n, i: abreE(q) }); if (g.cola.length > 8) g.cola.splice(0, g.cola.length - 3); }
    else if (m.t === 'frase' && j && !(g.fr > this.s.t - 0.6 && g.fr <= this.s.t)) { g.fr = this.s.t; this.suceso({ k: 'frase', de: j.id, f: Math.trunc(Math.abs(num(m.f, FRASES - 1))) }); }
    else if (m.t === 'elige' && this.fase === 'pretextos') this.escoge(i, m.p);
    else if (m.t === 'prueba' && this.fase === 'pueblo' && j) { g.prueba = (Array.isArray(m.ids) ? m.ids : []).filter((x, k, l) => PRETEXTOS.some(p => p.id === x) && l.indexOf(x) === k).slice(0, 3); this.asientos[i].mano = g.prueba; j.ids = g.prueba; j.e = arma(g.prueba); j.hp = j.e.vida; j.balas = j.e.balas; j.esc = j.e.escudo; this.cuenta(); }
    else if (m.t === 'usa' && this.fase === 'pueblo' && j) { if (m.q === 'barril') j.disfraz = j.disfraz ? 0 : 1; else if (m.q === 'canon') { j.x = 25.2; j.z = 16; j.y = 1.6; j.vx = -9; j.vy = 21; j.vz = -13; j.golT = 2.4; j.piso = false; j.saltos = j.e.saltos; } this.suceso({ k: 'usa', de: j.id, q: corto(m.q, 14) }); }
    else if (m.t === 'tomate' && this.fase === 'pueblo' && j && this.s.ps.length < 40) { const b = this.s.js[CUPO], d = h2(j.x - b.x, j.z - b.z) || 1, v = m.gordo ? 15 : 8.5, r = Math.min(9, d * 0.8), u = [(j.x - b.x) / d, (j.z - b.z) / d]; if (m.gordo) { j.inmune = 0; j.esc = 0; j.hp = 1; } chispa(this.s, b, u[0], 0, u[1], { x: j.x - u[0] * r, y: j.y + 0.9, z: j.z - u[1] * r, vx: u[0] * v, vy: 0, vz: u[1] * v, q: m.gordo ? 60 : 4, r: m.gordo ? 0.7 : 0.34, emp: m.gordo ? 14 : 3, vida: 3, exp: 0 }); }
    else if (m.t === 'nota' && m.n && typeof m.n === 'object') this.manda(null, { t: 'nota', n: m.n });
    else if (mio) { if (m.t === 'empieza' && this.fase === 'pueblo') this.empieza(m.reglas, !!m.suelta); else if (m.t === 'pueblo' && this.fase !== 'pueblo') this.aPueblo(); else if (m.t === 'otra' && this.fase === 'final') this.empieza(this.reglas, this.suelta); else if (m.t === 'ya' && this.fase === 'anuncio') this.T = Math.min(this.T, 0.3); else if (m.t === 'pausa') { this.pausa = !!m.v && this.solo; this.cuenta(); } }
  }
  get solo() { return [...this.gente.values()].filter(g => g.conectado).length < 2; }
  suceso(e) { this.pend.push(e); this.ev.push(e); }
  escoge(i, p) { if (i < 0 || !this.elige[i]?.includes(p) || this.elegido[i]) return; this.elegido[i] = p; dice(this.c, i, p); this.asientos[i].mano = this.c.mano[i]; if (this.c.extra[i]) this.ofrece(i); if (Object.keys(this.elige).every(k => this.elegido[k])) this.T = Math.min(this.T, 2.2); this.cuenta(); }
  /** La carta del cartel cobrado: se escoge después de la de siempre. */
  ofrece(i) { this.elige[i] = premio(this.c, i); delete this.c.extra[i]; delete this.elegido[i]; this.extra[i] = true; this.T = Math.max(this.T, 12); if (!this.gente.get(this.asientos[i].de)?.conectado) this.botEn[i] = 0.9 + i * 0.3; }
  // ── reloj
  tick(dt) {
    if (this.pausa) { if (this.solo) return; this.pausa = false; } for (const g of [...this.gente.values()]) if (!g.conectado && (g.se += dt) > 90) { this.sale(g.id, true); this.alSoltar(g.id); }
    if (this.fase === 'pueblo' || this.fase === 'juego') { this.acum = Math.min(0.25, this.acum + dt * (this.fase === 'juego' ? this.solo ? this.reglas.ritmo : 1 : 1)); while (this.acum >= DT && (this.fase === 'pueblo' || this.fase === 'juego')) { this.acum -= DT; this.uno(); } if (this.fase === 'pueblo') return; if (this.fase === 'juego') return; }
    if ((this.T -= dt) > 0) { if (this.fase === 'pretextos') for (const k in this.botEn) if (!this.elegido[k] && (this.botEn[k] -= dt) <= 0) this.escoge(+k, this.elige[k][(this.clave + +k) % 3]); return; }
    if (this.fase === 'anuncio') this.pasa('juego');
    else if (this.fase === 'caida') { this.op = { ...this.op, semilla: this.op.semilla + 1, interrumpe: null }; this.clave++; this.nueva(); this.pasa('juego'); }
    else if (this.fase === 'fin') { if (this.suelta) this.aPueblo(); else if (this.c.gana != null) this.pasa('final'); else { this.extra = {}; this.T = 0; for (const i of Object.keys(this.c.extra)) if (!this.elige[i]) this.ofrece(+i); this.pasa('pretextos'); } }
    else if (this.fase === 'pretextos') { for (let n = 0; n < 2; n++) for (const k in this.elige) if (!this.elegido[k]) this.escoge(+k, this.elige[k][0]); this.sigue(); }
  }
  uno() {
    const s = this.s, en = {}; this.asientos.forEach((a, i) => { const j = this.mapa[i]; if (a.blanco) { en[j] = {}; return; } const g = a.de != null ? this.gente.get(a.de) : null; if (!g?.conectado) return; const q = g.cola.shift(); if (q) { g.n = q.n; g.ult = q.i; } en[j] = g.ult ?? {}; });
    for (let i = 0; i < s.js.length; i++) { const a = this.ant[i], j = s.js[i]; a.x = j.x; a.y = j.y; a.z = j.z; }
    paso(s, en); let cobra = false; for (const e of s.ev) { const c = { ...e }; this.ev.push(c); this.pend.push(c); if (this.c && !this.suelta && this.fase === 'juego') { const de = this.mapa.indexOf(e.de), a = typeof e.a === 'number' ? this.mapa.indexOf(e.a) : -1, antes = this.c.cartel[de]?.va; if (anota(this.c, { ...e, de, a, por: this.mapa.indexOf(e.por ?? -1) }) >= 0 || antes !== this.c.cartel[de]?.va) cobra = true; } } if (cobra) this.cuenta();
    if (++this.n % 2 === 0) { if (!this.solo) this.manda(null, { ...foto(s, this.pend), c: this.clave, a: Object.fromEntries([...this.gente.values()].map(g => [g.id, g.n])) }); this.pend.length = 0; }
    if (s.fin && this.fase === 'juego' && CAIDAS.includes(s.modo) && ++this.caidas[s.fin.gana] < 2) { if (!this.solo) this.manda(null, { ...foto(s, this.pend), c: this.clave, a: {} }); this.pend.length = 0; this.pasa('caida'); return; }
    if (s.fin && this.fase === 'juego') { this.elegido = {}; this.elige = {}; this.botEn = {}; const l = cierra(this.c, s.fin.gana, s.modo); for (const { i, tres } of l) { this.elige[i] = tres; const g = this.gente.get(this.asientos[i].de); if (!g?.conectado) this.botEn[i] = 0.6 + i * 0.5; } if (!this.solo) this.manda(null, { ...foto(s, this.pend), c: this.clave, a: {} }); this.pend.length = 0; this.pasa('fin'); }
  }
}
export const cierraE = (i) => { const m = i.mira ?? { x: 0, y: 0, z: 0 }, r = (v) => Math.round((v ?? 0) * 1000) / 1000; return [r(i.x), r(i.z), r(m.x), r(m.y), r(m.z), (i.salta ? 1 : 0) | (i.rueda ? 2 : 0) | (i.dispara ? 4 : 0) | (i.laza ? 8 : 0) | (i.niega ? 16 : 0)]; };
export const abreE = (q) => { const b = Math.trunc(num(q[5], 31)), x = num(q[2]), z = num(q[4]); return { x: num(q[0]), z: num(q[1]), mira: x || z ? { x, y: num(q[3]), z } : null, salta: !!(b & 1), rueda: !!(b & 2), dispara: !!(b & 4), laza: !!(b & 8), niega: !!(b & 16) }; };
