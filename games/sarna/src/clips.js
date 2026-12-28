// Qué poses se ven en cada estado. La simulación manda los tiempos; acá solo se reparten los dibujos.
// Cada clip es [[pose, cuadros a 24/s], …]: la pose se sostiene esos cuadros y salta a la que sigue (ver MOV en el kit).
import { N, fuerza } from './sim.js';
const largo = (k) => k.reduce((a, q) => a + q[1], 0) / 24;

export function clipsSarna(m) {
  const c = m.clip, [d1, d2] = c['Duele'], a = c['Tajo aéreo'].map(q => q[0]), b = c['Mordida'].map(q => q[0]), pr = c['Prendida'].map(q => q[0]), g = c['Guardia'].map(q => q[0]);
  return {
    guardia: [[g[0], 5], [g[1], 5], [g[2], 3], [g[1], 4]], rasca: c['Rascarse'], correr: c['Correr'].map(([p]) => [p, 2.5]),
    tajo: [c['Tajo 1'], c['Tajo 2'], [[a[1], 4], [a[2], 2.2], [a[3], 1], [a[4], 4], [a[5], 1.4], [a[7], 3.4]]],
    muerde: [[b[1], 2.5], [b[2], 1.6], [b[3], 3], [b[4], 5]], prendida: [[pr[0], 90]], jala: [[[pr[1], 3], [pr[0], 60]], [[pr[2], 3], [pr[0], 60]]],
    dash: c['Dash'], salta: [[a[2], 9]], duele: [d1, d2, [d2[0], 9]], cae: [d1, c['Cae'][1], [c['Cae'][2][0], 9]], aulla: c['Aulla'],
  };
}
export function clipsMano(m) {
  const c = m.clip, r = c['Rugido'].map(q => q[0]), z = c['Manotazo'].map(q => q[0]), g = c['Golpeada'].map(q => q[0]), e = c['Embestida'].map(q => q[0]), b = c['Barrido'], d = c['Dispara'], x = c['Muere'];
  return {
    acecho: c['Acecho'], trote: c['Acecho'].map(([p]) => [p, 2]), ruge: [[r[0], 4], [r[1], 7], [r[2], 2], [r[3], 3], [r[4], 3], [r[3], 3], [r[4], 3]], aviso: [[z[0], 3], [z[1], 30]], aplasta: [[z[2], 5], [z[3], 2]], trabada: c['Trabada'], choque: [[g[1], 5], [g[2], 3]], golpe: [[g[1], 5], [g[2], 5], [g[0], 4]],
    gira: [b[0]], barre: [[b[1][0], 3], [b[2][0], 8], [z[0], 8]], carga: [[z[0], 2], [e[0], 30]], corre: e.slice(1).map(p => [p, 2]), agacha: [[r[1], 9]], salto: [[r[2], 60]], puno: c['Puño'], apunta: [d[0]], dispara: [[d[1][0], 6], [d[0][0], 8]], muere: [x[0], [x[1][0], 5], [x[2][0], 30]],
  };
}
/** → [clip, segundos, opciones] */
export function verSarna(s, C) {
  const p = s.p; if (s.fase === 'gano') return [C.aulla, s.listo, { repite: true }];
  switch (p.est) {
    case 'libre': { const v = Math.hypot(p.vx, p.vz); return v > 1.2 ? [C.correr, s.t * Math.max(.7, v / N.correr), { repite: true }] : p.quieto > 6 ? [C.rasca, p.quieto, { repite: true }] : [C.guardia, p.quieto, { repite: true }]; }
    case 'tajo': return [C.tajo[p.n], p.c, { dur: N.tajo[p.n].fin }]; case 'prendida': return p.muerdes ? [C.jala[p.muerdes % 2], N.prendida.cada - p.jala, {}] : [C.prendida, p.c, {}]; default: return [C[p.est], p.c, {}];
  }
}
export function verMano(m, C) {
  const rep = { repite: true }, golpeSeco = m.c < .28;
  if (m.tipo === 'mano') switch (m.est) { case 'llega': return [C.salto, 0, {}]; case 'acecho': return [C.acecho, m.c * (1 + fuerza(m) * .2), rep]; case 'trabada': return golpeSeco ? [m.T > 2 ? C.choque : C.aplasta, m.c, {}] : [C.trabada, m.c - .28, rep]; case 'corre': return [C.corre, m.c, rep]; default: return [C[m.est] || C.acecho, m.c, {}]; }
  switch (m.est) {
    case 'nace': return [C.salto, 0, {}]; case 'acecho': return m.tipo === 'puno' ? [C.puno, m.c, rep] : [C.trote, m.c, rep]; case 'golpe': return [C.golpe, m.c, {}]; case 'trabada': return m.tipo === 'puno' && golpeSeco ? [C.aplasta, m.c, {}] : [C.trabada, m.c, rep];
    case 'aviso': return [m.tipo === 'manita' ? C.agacha : m.tipo === 'dedo' ? C.apunta : C.aviso, m.c, {}]; case 'ataca': return m.tipo === 'dedo' ? [C.dispara, m.c, {}] : m.c < .3 ? [C.salto, 0, {}] : [C.trabada, m.c, rep]; default: return [C.acecho, m.c, rep];
  }
}
export { largo };
