// Fotos de la simulación para la red: arreglos cortos de números. `foto(s)` la toma, `revela(s, f)` la pone sobre una simulación gemela.
const FJ = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'hp', 'esc', 'balas', 'tiro', 'rec', 'lazo', 'men', 'menOn', 'rod', 'rodOn', 'saltos', 'atonta', 'frio', 'golT', 'susto', 'inmune', 'terco', 'carga', 'rdx', 'rdz', 'disfraz', 'ven', 'dolor', 'kos'];
const FP = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'r', 'eq', 'de', 'ven', 'hie', 'exp'], FC = ['x', 'y', 'z', 'vx', 'vz', 'de', 'gol'];
const r = (v) => Math.round(v * 100) / 100, saca = (o, l) => l.map(k => r(o[k]));
export function foto(s, ev = []) {
  return { t: 's', T: r(s.t), j: s.js.map(j => [...saca(j, FJ), (j.piso ? 1 : 0) | (j.vivo ? 2 : 0) | (j.apreto ? 4 : 0) | (j.anima ? 8 : 0), j.lleva ? s.cosas.indexOf(j.lleva) : -1, r(j.mira.x), r(j.mira.y), r(j.mira.z), r(Math.min(99, j.revive))]), p: s.ps.slice(-120).map(p => saca(p, FP)), k: s.cosas.map(c => saca(c, FC)), n: s.nubes.map(n => [n.k === 'polvo' ? 0 : 1, r(n.x), r(n.y), r(n.z), r(n.r), n.eq, n.de]), d: s.dobles.map(d => [r(d.x), r(d.y), r(d.z), d.eq, d.de]), b: s.bomba ? [s.bomba.de, r(s.bomba.t)] : 0, i: s.inter ? [s.inter.id, r(s.inter.t), r(s.inter.x), r(s.inter.y), r(s.inter.z)] : 0, q: s.pts.map(r), v: r(s.verdad), l: s.modo === 'mina' ? s.cajas.map(c => [c.n, r(c.cae)]) : 0, g: s.gano, f: s.fin, e: ev };
}
export function revela(s, f) {
  s.t = f.T; f.j.forEach((q, i) => { const j = s.js[i], n = FJ.length; if (!j) return; FJ.forEach((k, a) => { j[k] = q[a]; }); j.piso = !!(q[n] & 1); j.vivo = !!(q[n] & 2); j.apreto = !!(q[n] & 4); j.anima = !!(q[n] & 8); j.lleva = q[n + 1] >= 0 ? s.cosas[q[n + 1]] : null; j.mira = { x: q[n + 2], y: q[n + 3], z: q[n + 4] }; j.revive = q[n + 5]; });
  s.ps = f.p.map(q => Object.fromEntries(FP.map((k, i) => [k, q[i]]))); f.k.forEach((q, i) => { if (s.cosas[i]) FC.forEach((k, a) => { s.cosas[i][k] = q[a]; }); });
  const junta = (viejos, nuevos) => nuevos.map(n => viejos.find(v => v.k === n.k && v.de === n.de && v.x === n.x && v.z === n.z) ?? n);
  s.nubes = junta(s.nubes, f.n.map(([k, x, y, z, r, eq, de]) => ({ k: k ? 'nopal' : 'polvo', x, y, z, r, eq, de, t: 1 }))); s.dobles = junta(s.dobles, f.d.map(([x, y, z, eq, de]) => ({ x, y, z, eq, de, t: 1 })));
  if (f.b && s.bomba) { s.bomba.de = f.b[0]; s.bomba.t = f.b[1]; } s.inter = f.i ? { id: f.i[0], t: f.i[1], x: f.i[2], y: f.i[3], z: f.i[4] } : null; s.pts = f.q; s.verdad = f.v; s.gano = f.g; s.fin = f.f;
  if (f.l) { const m = new Map(f.l); s.cajas = s.cajas.filter(c => { if (m.has(c.n)) { c.cae = m.get(c.n); return true; } c.fuera = true; return false; }); }
}
