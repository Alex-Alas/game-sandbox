// Dicen-Que: el pueblo donde se entra. PUNTOS son datos (dónde pararse y qué pasa); lo demás es cómo se ve y los juguetes que no afectan a nadie.
import { personaje } from '../libro/cuenteros.js';
import * as THREE from 'three';
import { Obra, T, rotulo, semilla } from '../libro/piezas.js';
import { CUENTEROS, MUNDO } from '../datos.js';
import { malla, conFabrica, pinta } from './dibujo.js';
import { aspas } from './atrezo.js';

export const PUNTOS = [
  { id: 'saloon', x: 0, z: -12.6, r: 3.2, nombre: 'Saloon La Última Palabra', que: 'Contar un cuento', alto: 4.6 },
  { id: 'correo', x: -13.5, z: -13, r: 2.6, nombre: 'Correo', que: 'Leer y dejar notas', alto: 3.6 },
  { id: 'sastre', x: 13.5, z: -13, r: 2.6, nombre: 'Sastrería', que: 'Cambiar de cuentero y de ropa', alto: 3.6 },
  { id: 'botica', x: -20.2, z: -9, r: 2.6, nombre: 'Botica de Remedios', que: 'Probar pretextos', alto: 3.6 },
  { id: 'optica', x: 20.2, z: -9, r: 2.6, nombre: 'Óptica Buenavista', que: 'Calibrar mirada y mandos', alto: 3.6 },
  { id: 'diligencia', x: -22.6, z: 11, r: 2.6, nombre: 'Diligencia', que: 'Jugar con amigos', alto: 3.4 },
  { id: 'cartelera', x: 8.5, z: 5.8, r: 2.4, nombre: 'Cartelera', que: 'Practicar un lugar', alto: 3 },
  { id: 'nadie', x: 3.4, z: 1.7, r: 2.2, nombre: MUNDO.narrador.nombre, que: 'Que te lo explique otra vez', alto: 3 },
  { id: 'libro', x: 12, z: -6.6, r: 1.9, nombre: 'El Libro', que: 'Abrir la historia completa', alto: 2.4 },
  { id: 'barril', x: -11.6, z: 7.6, r: 1.8, nombre: 'Barril vacío', que: 'Meterte', alto: 2, juguete: true },
  { id: 'canon', x: 25.2, z: 16, r: 1.9, nombre: 'Cañón de correos', que: 'Mandarte por paquetería', alto: 2.6, juguete: true },
  { id: 'cohetes', x: 3.4, z: -32, r: 1.8, nombre: 'Palanca sin letrero', que: 'Bajarla', alto: 2, juguete: true, y: 6 },
];
export const cerca = (p) => { let m = 1e9, q = null; for (const o of PUNTOS) { const d = Math.hypot(p.x - o.x, p.z - o.z); if (d < o.r && d < m && Math.abs(p.y - (o.y ?? 0)) < 1.6) { m = d; q = o; } } return q; };
export const PIANO = { x: -5.4, z: 13, n: 10, w: 1.2, d: 2.6, notas: [0, 2, 4, 7, 9, 12, 14, 16, 19, 21] };
const VECINOS = [['remedios', -18.4, -5, 1.1], ['casimira', 18.2, -5.4, -1.1], ['dolores', 9.6, -14.4, -0.3], ['huesos', -16.8, 8.6, 1.9], ['eusebio', -8.7, -14.6, 0.5], ['malaquias', 5.7, -14.2, -0.4], ['lalo', 10.6, 7.4, -1.2]];
export const chisme = (p) => { for (const [id, x, z] of VECINOS) if (Math.hypot(p.x - x, p.z - z) < 2.6) { const c = CUENTEROS.find(c => c.id === id); return [c.nombre, c.chisme]; } return null; };

function gallina() { const q = new Obra(); q.bola(0, 0.35, 0, 0.32, '#fff', { n: 1, sz: 1.2 }).bola(0, 0.7, 0.3, 0.17, '#fff', { n: 1 }).cono(0, 0.64, 0.5, 0.06, 0.18, T.sol, { rx: 1.57, n: 5 }).bola(0, 0.9, 0.3, 0.08, T.rojo, { n: 0 }); for (const s of [-1, 1]) q.cil(s * 0.1, 0, 0, 0.03, 0.2, T.sol, { n: 4 }); return q.malla(); }
/** Levanta el pueblo dentro de `g`. Devuelve { cuadro(t, dt, s, pose, fx), punta } */
export function levanta(g, o) {
  const R = semilla(12), isla = (x, y, z, r, c, k) => o.isla(x, y, z, r, r, r * 1.3, { semilla: k, techo: c, arriba: T.coral, abajo: T.violeta, exp: 0.7, n: 22, capas: 6 });
  o.isla(0, 0, 0, 29, 22, 15, { semilla: 5, techo: '#f7bd84', exp: 0.42, n: 40 });
  for (const [x, z, w, d, c] of [[0, 3, 4.6, 34, '#fbd09a'], [0, -10.6, 46, 4.4, '#fbd09a'], [17, 14, 15.4, 10.4, '#ffb070']]) o.caja(x, 0.004, z, w, 0.016, d, c, { sinTinta: true });
  const casa = (x, z, w, h, d, c, t, s, ry = 0, f = 0) => { o.casa(x, 0, z, w, h, d, c, { semilla: s, ry, forma: f, techo: s % 2 ? T.violeta : '#b83a4a' }); const r = rotulo(t, { ancho: w * 0.72, w: 1024, h: 200 }), u = d / 2 + 0.34; r.position.set(x + Math.sin(ry) * u, h * 0.97, z + Math.cos(ry) * u); r.rotation.y = ry; g.add(r); };
  casa(0, -17.5, 11.6, 8, 5.6, '#d8322f', 'LA ÚLTIMA PALABRA', 11, 0, 1); casa(-13.5, -17.5, 6.8, 5.4, 4.8, '#3f8fc4', 'CORREO', 4, 0, 2); casa(13.5, -17.5, 6.8, 5.8, 4.8, '#7a4fc0', 'SASTRE', 7, 0, 0);
  casa(-24.5, -9, 7, 5, 4.6, '#23a6a6', 'BOTICA', 8, 1.5708, 3); casa(24.5, -9, 7, 5.4, 4.6, '#ffb52e', 'ÓPTICA', 13, -1.5708, 2); Obra.humos.push([-23.4, 6.9, -10.6, ['#c07bff', '#59e1ff', '#8fe04a']]);
  // tarima y estatua: nadie recuerda de quién es
  o.cil(0, 0, -3, 3.9, 0.5, '#c98a6a', { n: 12 }).cil(0, 0.5, -3, 3.5, 0.03, '#ffd9a0', { n: 12 }).caja(0, 0.5, -3, 1.7, 1.5, 1.7, '#a88fb0').caja(0, 2, -3, 1.9, 0.2, 1.9, '#c9b3cf'); o.torno(0, 2.2, -3, [[0, 0.02], [1.3, 0], [1.75, 0.35], [1.68, 0.42], [0.8, 0.2]], '#c9b3cf').torno(0, 2.35, -3, [[0.82, 0], [0.7, 1.1], [0.35, 1.25], [0, 1.05]], '#d9c6de');
  // cartelera, diligencia, libro, barriles, cañón
  o.caja(8.5, 0, 4, 0.2, 2.8, 0.2, T.maderaO, { ry: 0 }).caja(7, 0, 4, 0.2, 2.9, 0.2, T.maderaO).caja(10, 0, 4, 0.2, 2.9, 0.2, T.maderaO).caja(8.5, 0.7, 4, 3.4, 1.9, 0.16, T.madera); [['#ff4f9a', 7.35], ['#59e1ff', 8.1], ['#ffc62e', 8.9], ['#7fc93f', 9.65]].forEach(([c, x], i) => { for (const s of [-1, 1]) o.caja(x, 0.95 + i % 2 * 0.12, 4 + s * 0.1, 0.62, 1.2, 0.03, c, { rz: (i - 1.5) * 0.05 }).caja(x, 1.35, 4 + s * 0.12, 0.34, 0.34, 0.03, T.tinta, { rz: 0.4 }); });
  o.carreta(-25, 0, 11, 1.25, 1.5708, '#ff9ac4'); for (const s of [-1, 1]) o.cil(-24, 0, 11 + s * 1.62, 0.07, 2.9, T.maderaO, { n: 6 }).caja(-24, 2.8, 11 + s * 1.5, 0.07, 0.07, 0.34, T.maderaO).farol(-24, 2.4, 11 + s * 1.42, 0.22, '#ffcf5a', 0.22);
  o.cil(12, 0, -8, 0.7, 0.8, '#a88fb0', { n: 8 }).caja(12.36, 0.9, -8, 0.74, 0.08, 1, T.hueso, { rz: 0.18 }).caja(11.64, 0.9, -8, 0.74, 0.08, 1, T.hueso, { rz: -0.18 }).caja(12, 0.84, -8, 1.6, 0.05, 1.1, '#8a2540');
  for (const [x, z, k] of [[-13, 6.5, 1.35], [-14.3, 7.1, 0.9], [-12.4, 5.2, 1.1]]) o.barril(x, 0, z, k);
  o.cil(25.2, 0.5, 16, 0.75, 2.6, '#3f2a6e', { rz: 0.55, rx: -0.5, r2: 0.62, n: 12 }).aro(25.2, 0.6, 16.7, 0.6, 0.12, T.maderaO, { n: 12 }).aro(25.2, 0.6, 15.2, 0.6, 0.12, T.maderaO, { n: 12 });
  // cancha
  for (const s of [-1, 1]) { const x = 17 + s * 8; for (const z of [11.8, 16.2]) o.caja(x, 0, z, 0.26, 2.3, 0.26, s > 0 ? '#d8322f' : '#23a6a6'); o.caja(x, 2.2, 14, 0.26, 0.26, 4.7, s > 0 ? '#d8322f' : '#23a6a6'); for (let i = 0; i < 4; i++) for (const q of [-1, 1]) o.caja(x, 0, 14 + q * (3.1 + i * 0.9), 0.16, 0.8, 0.16, T.hueso); } o.cil(17, 0.02, 14, 1.6, 0.02, '#fff0d6', { n: 20 }).cil(17, 0.03, 14, 1.4, 0.02, '#ffb070', { n: 20 });
  // tiro al blanco: valla y dianas detrás de los muñecos
  o.caja(-21.5, 0.85, 19, 6.8, 0.2, 0.7, T.madera); for (const x of [-24.6, -21.5, -18.4]) o.caja(x, 0, 19, 0.24, 0.9, 0.5, T.maderaO);
  for (const [x, z] of [[-24, 20.4], [-19, 20.6]]) { o.cil(x, 1.8, z, 1.1, 0.15, '#fff', { rx: -1.5708, n: 16 }).cil(x, 1.83, z - 0.06, 0.75, 0.15, T.rojo, { rx: -1.5708, n: 16 }).cil(x, 1.86, z - 0.12, 0.36, 0.15, '#fff', { rx: -1.5708, n: 12 }); o.caja(x, 0, z + 0.1, 0.2, 1.8, 0.2, T.maderaO); }
  // campanario
  for (const s of [-1, 1]) o.caja(6.4 + s * 0.7, 0, -12.3, 0.16, 3.6, 0.16, T.madera); o.caja(6.4, 3.5, -12.3, 2, 0.2, 0.3, T.maderaO).cono(6.4, 3.7, -12.3, 1.3, 0.8, T.violeta, { n: 4, ry: 0.785 });
  // islas y vegetación
  o.isla(0, 6, -34, 5.8, 5.3, 9, { semilla: 21, techo: '#ffd08a', exp: 0.6, n: 24 }); isla(37, 3, 2, 4.8, T.pasto, 31); isla(-37, 3, 4, 4.8, '#ff9f6b', 33);
  for (const [x, y, z, h] of [[-27, 0, 2, 2.6], [27, 0, 7.6, 2.2], [-8, 0, 19.6, 2.8], [5, 0, 19.8, 2], [26, 0, -18, 3], [-27, 0, -17, 2.4], [-40, 3, 2, 2.4], [-35, 3, 7.4, 1.8], [-4, 6, -37, 2]]) o.cactus(x, y, z, h);
  for (const [x, z] of [[40, 4.6], [34.6, -0.6], [39, -1.4]]) o.cil(x, 3, z, 0.18, 1.2, T.maderaO).cono(x, 4, z, 1, 1.6, T.pastoO, { n: 7 }).cono(x, 4.9, z, 0.7, 1.3, '#3c9474', { n: 7 });
  o.arco(0, -1, 24, 7, { ancho: 1.1 }); o.penon(-27.5, 0, -19, 1.6, 6, { semilla: 4 }).penon(28, 0, 14, 1.3, 4, { semilla: 8 });
  for (let i = 0; i < 26; i++) { const a = R() * 6.283, x = Math.cos(a) * (18 + R() * 8), z = Math.sin(a) * (15 + R() * 5); if (Math.abs(z) < 12 && Math.abs(x) < 21 || x > 8 && z > 8) continue; o.mete(new THREE.DodecahedronGeometry(0.2 + R() * 0.3, 0), i % 2 ? '#e2574f' : '#d98a6a', x, 0.1, z); }
  for (const x of [-9, 9]) { o.cil(x, 0, 1, 0.1, 4, T.maderaO, { n: 6 }); } for (let i = 0; i <= 8; i++) o.farol(-9 + i * 2.25, 4.5 - Math.sin(i / 8 * 3.1416) * 0.7, 1, 0.14, ['#ff4f9a', '#ffc62e', '#59e1ff'][i % 3], 0.16);
  for (const [x, y, z] of [[-9, 0, -9.5], [25.5, 0, 2], [-25.5, 0, 4], [0, 6, -37.5], [38, 3, 4.8], [-38, 3, 6.8]]) o.cil(x, y, z, 1.35, 0.14, T.maderaO, { n: 14 }).cil(x, y + 0.12, z, 1.15, 0.1, T.rosa, { n: 14, luz: 1 }).cil(x, y + 0.16, z, 0.6, 0.1, '#fff', { n: 12, luz: 1 });
  o.caja(3.4, 6, -33, 0.5, 0.5, 0.5, T.madera);

  // lo que se mueve
  const pon = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; }, hace = (f) => { const q = new Obra(); f(q); return malla(q); };
  const teclas = Array.from({ length: PIANO.n }, (_, i) => { const m = pon(hace(q => q.caja(0, 0, 0, PIANO.w - 0.08, 0.1, PIANO.d, ['#fff', '#ffe9c2'][i % 2]).caja(0, 0.1, PIANO.d * 0.36, PIANO.w * 0.5, 0.02, 0.5, ['#ff4f9a', '#ffc62e', '#59e1ff', '#7fc93f', '#a45be8'][i % 5], { luz: 1 })), PIANO.x + (i + 0.5) * PIANO.w - 0.6, 0.02, PIANO.z); m.pisada = false; return m; });
  const campana = pon(hace(q => q.torno(0, -0.95, 0, [[0.62, 0], [0.5, 0.2], [0.36, 0.7], [0.12, 0.95]], T.sol).bola(0, -0.95, 0, 0.14, T.tinta, { n: 1 })), 6.4, 3.45, -12.3), gong = pon(hace(q => q.cil(0, 0, 0, 0.9, 0.1, T.sol, { rx: 1.5708, n: 18 })), -37, 4.6, 2.6);
  const boti = Array.from({ length: 8 }, (_, i) => { const m = pon(hace(q => q.cil(0, 0, 0, 0.14, 0.4, ['#7fe0d4', '#ff8a4a', '#a7f06a', '#c07bff'][i % 4], { n: 7 }).cil(0, 0.38, 0, 0.06, 0.24, '#fff0d6', { n: 6 })), -24.3 + i * 0.8, 1.05, 19); m.vuelve = 0; return m; });
  const gall = Array.from({ length: 5 }, (_, i) => { const m = pon(conFabrica(null, gallina), -4 + i * 3, 0, 9 + i % 3); m.va = [m.position.x, m.position.z]; m.t = R() * 3; return m; });
  const vec = VECINOS.map(([id, x, z, ry]) => conFabrica(null, () => { const p = personaje(id, {}, { arma: false }); p.scale.setScalar(0.95); p.rotation.y = ry; return pon(p, x, 0, z); })), nadie = pon(conFabrica(null, () => personaje('nadie')), 3.4, 0, 0.4); nadie.scale.setScalar(1.15); nadie.rotation.y = 0.2;
  const palanca = pon(hace(q => q.cil(0, 0, 0, 0.07, 0.9, T.tinta, { n: 6 }).bola(0, 0.95, 0, 0.16, T.rojo, { n: 1 })), 3.4, 6.45, -33); const asp = pon(hace(q => aspas(q, 1.35)), -8.4, 7.1, -19.3); let bat = 0, gon = 0, rotas = 0;
  return {
    baja() { palanca.rotation.x = 1.2; },
    cuadro(t, dt, s, pose, fx) {
      teclas.forEach((m, i) => { let p = false; for (const j of s.js) if (j.vivo && j.y < 0.4 && Math.abs(j.x - m.position.x) < PIANO.w / 2 && Math.abs(j.z - PIANO.z) < PIANO.d / 2) p = true; if (p && !m.pisada) { fx.nota(PIANO.notas[i], m.position); fx.papel(m.position.x, 0.5, m.position.z, 3, ['#fff', T.rosa]); } m.pisada = p; m.position.y += ((p ? -0.05 : 0.02) - m.position.y) * Math.min(1, dt * 20); });
      const toca = (m, r) => s.ps.some(p => Math.abs(p.x - m.position.x) < r && Math.abs(p.z - m.position.z) < r && Math.abs(p.y - m.position.y + 0.3) < r);
      if (bat < 1.6 && toca(campana, 0.9)) { bat = 2; fx.toque('campana', campana.position); } if (gon < 1.6 && toca(gong, 1.1)) { gon = 2; fx.toque('gong', gong.position); } bat = Math.max(0, bat - dt); gon = Math.max(0, gon - dt); campana.rotation.x = Math.sin(t * 9) * bat * 0.35; gong.rotation.x = Math.sin(t * 24) * gon * 0.12;
      for (const m of boti) { if (m.vuelve > 0) { if ((m.vuelve -= dt) <= 0) m.visible = true; } else if (toca(m, 0.45)) { m.visible = false; m.vuelve = 6; fx.papel(m.position.x, 1.4, m.position.z, 8, ['#7fe0d4', '#fff', '#a7f06a']); fx.toque('botella', m.position); fx.botella(++rotas, boti.every(b => !b.visible)); } }
      for (const m of gall) { let q = null, d = 3.2; for (const j of s.js) if (j.vivo) { const e = Math.hypot(j.x - m.position.x, j.z - m.position.z); if (e < d) { d = e; q = j; } } if (q) { m.va = [m.position.x + (m.position.x - q.x) * 2, m.position.z + (m.position.z - q.z) * 2]; m.susto = 1; } else if ((m.t -= dt) <= 0) { m.t = 1.5 + Math.random() * 4; m.va = [Math.random() * 24 - 12, 5 + Math.random() * 13]; } m.va[0] = Math.max(-15, Math.min(8, m.va[0])); m.va[1] = Math.max(4, Math.min(19, m.va[1])); const x = m.va[0] - m.position.x, z = m.va[1] - m.position.z, e = Math.hypot(x, z), v = m.susto > 0 ? 6 : 1.2; m.susto = Math.max(0, (m.susto ?? 0) - dt); if (e > 0.2) { m.position.x += x / e * v * dt; m.position.z += z / e * v * dt; m.rotation.y = Math.atan2(x, z); m.position.y = Math.abs(Math.sin(t * v * 3)) * 0.12; } }
      const yo = fx.yo; vec.forEach((p, i) => { p.anima(t + i, 0); if (yo && Math.hypot(yo.x - p.position.x, yo.z - p.position.z) < 5) { const d = Math.atan2(yo.x - p.position.x, yo.z - p.position.z) - p.rotation.y; p.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 4); } }); nadie.anima(t, 0); if (yo) { const d = Math.atan2(yo.x - nadie.position.x, yo.z - nadie.position.z) - nadie.rotation.y; nadie.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 3); }
      asp.rotation.z = t * 0.7; palanca.rotation.x += (-0.5 - palanca.rotation.x) * Math.min(1, dt * 2);
    },
  };
}
